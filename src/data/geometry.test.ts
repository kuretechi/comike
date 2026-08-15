import { describe, expect, it } from 'vitest'
import { spacePoint } from './geometry'
import { HALLS, maxSpaceNumber, placementOf } from './venue'

const SPACE_PITCH = 1.8

describe('spacePoint', () => {
  it('会場に無いブロックは null を返す', () => {
    expect(spacePoint('★', 1, 'a')).toBeNull()
  })

  it('島の番号は右列を下から上、左列を上から下へ進む', () => {
    const placement = placementOf('い', 1)!
    const rows = placement.block.spaces / 2
    const bottomRight = spacePoint('い', 1, 'a')!
    const topRight = spacePoint('い', rows, 'a')!
    const topLeft = spacePoint('い', rows + 1, 'a')!
    expect(topRight.y).toBeLessThan(bottomRight.y)
    expect(topLeft.x).toBeLessThan(topRight.x)
    expect(topLeft.y).toBeCloseTo(topRight.y)
  })

  it('隣り合う番号はスペース間口の分だけ離れる', () => {
    const first = spacePoint('い', 1, 'a')!
    const second = spacePoint('い', 2, 'a')!
    expect(first.y - second.y).toBeCloseTo(SPACE_PITCH)
  })

  it('壁サークルはホールの壁沿いに並ぶ', () => {
    const first = spacePoint('ア', 1, 'a')!
    const second = spacePoint('ア', 2, 'a')!
    expect(first.y).toBe(second.y)
    expect(first.x - second.x).toBeCloseTo(SPACE_PITCH)
  })

  it('ホールごとに離れた座標になる', () => {
    const east = spacePoint('ソ', 1, 'a')!
    const south = spacePoint('c', 1, 'a')!
    expect(Math.abs(east.x - south.x)).toBeGreaterThan(100)
  })

  it('全ホールの全スペースが座標を持つ', () => {
    for (const hall of HALLS) {
      for (const block of hall.blocks) {
        for (const number of [block.numberFrom, maxSpaceNumber(block.label)]) {
          expect(spacePoint(block.label, number, 'a')).not.toBeNull()
        }
      }
    }
  })
})
