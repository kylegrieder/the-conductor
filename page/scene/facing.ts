import { Matrix4, Vector3, type Quaternion } from 'three';

const UP = new Vector3(0, 1, 0);
const [side, top, turn] = [new Vector3(), new Vector3(), new Matrix4()];

// The shortest turn from one direction to another would roll whatever climbs a slope on its side.
export function face(rotation: Quaternion, ahead: Vector3, up: Vector3 = UP): Quaternion {
    side.crossVectors(up, ahead).normalize();
    top.crossVectors(ahead, side);
    return rotation.setFromRotationMatrix(turn.makeBasis(side, top, ahead));
}
