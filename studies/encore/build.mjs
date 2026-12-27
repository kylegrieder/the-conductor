import {readFileSync, writeFileSync, mkdtempSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

function animate(stage,cels,timing) {
    const {fps,holds}=timing;
    const frames=holds.flatMap(([id,n])=>Array(n).fill(id));
    if(frames.length!==fps*2 || frames.some(id=>!cels[id-1])) throw Error('Invalid exposures');
    const inside=s=>s.slice(s.indexOf('>')+1,s.lastIndexOf('</svg>'));
    const style=cels.map((_,i)=>{
        const steps=frames.map((id,j)=>{
            const visible=Number(id===i+1);
            if(j && frames[j-1]===id)return '';
            return (j*100/frames.length).toFixed(6)+'%{opacity:'+visible+'}';
        }).join('');
        return '@keyframes hold'+i+'{'+steps+'100%{opacity:'+Number(i===0)+'}}\n#cel'+i+'{animation:hold'+i+' 2s steps(1,end) infinite}';
    }).join('\n');
    const layers=cels.map((s,i)=>'<g id="cel'+i+'" opacity="'+Number(i===0)+'">'+inside(s)+'</g>').join('\n');
    return stage.replace('</svg>', '<style>\n'+style+'\n@media(prefers-reduced-motion:reduce){g[id^="cel"]{animation:none!important}}\n</style>\n<g stroke-linecap="round" stroke-linejoin="round">'+layers+'</g>\n</svg>\n');
}

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=p=>readFileSync(p,'utf8');
const {fps,holds}=JSON.parse(read('timing.json'));
const frames=holds.flatMap(([id,count])=>{
assert(Number.isInteger(count)&&count>0&&Number.isInteger(id)&&id>0);
return Array(count).fill(id);
});
assert.equal(frames.length,2*fps);
const unique=[...new Set(frames)].sort((a,b)=>a-b);
assert.equal(unique.length,Math.max(...unique));
const art=Object.fromEntries(unique.map(id=>[id,read('cels/'+String(id).padStart(2,'0')+'.svg')]));
const bg=read('stage.svg');
const uri=s=>'data:image/svg+xml;base64,'+Buffer.from(s).toString('base64');
const data={fps,frames,stage:uri(bg),art:Object.fromEntries(unique.map(id=>[id,uri(art[id])]))};
writeFileSync('review.html',read('review.template').replace('__DATA__',JSON.stringify(data)));
writeFileSync('encore.svg',animate(bg,Object.values(art),{fps,holds}));
console.log(unique.length,'drawings,',frames.length,'exposures');
if(process.argv.includes('--viewer-only'))process.exit(0);
const tmp=mkdtempSync(join(tmpdir(),'encore-'));
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
try{
const inside=s=>s.slice(s.indexOf('>')+1,s.lastIndexOf('</svg>'));
for(const id of unique){
const file=join(tmp,id+'.svg');
writeFileSync(file,bg.replace('</svg>', '<g stroke-linecap="round" stroke-linejoin="round">'+inside(art[id])+'</g></svg>'));
execFileSync('inkscape',[file,'-o',join(tmp,id+'.png')],{stdio:'inherit'});
}
frames.forEach((id,i)=>symlinkSync(join(tmp,id+'.png'),join(tmp,'f'+i+'.png')));
const input=['-framerate',String(fps),'-i',join(tmp,'f%d.png'),'-an'];
ff(...input,'-pix_fmt','yuv420p','-c:v','libx264','-crf','14','-movflags','+faststart','encore.mp4');
ff(...input,'-filter_complex','scale=560:560:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4','-loop','0','encore.gif');
ff(...input,'-vf','select=not(mod(n\\,4)),scale=260:260,tile=4x3','-frames:v','1','proof.png');
}finally{rmSync(tmp,{recursive:true,force:true})}
