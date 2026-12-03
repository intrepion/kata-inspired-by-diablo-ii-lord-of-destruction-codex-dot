import assert from 'node:assert/strict';
export {describe,it} from 'node:test';
export const expect=a=>({
  toBe:b=>assert.strictEqual(a,b),
  toEqual:b=>assert.deepStrictEqual(a,b),
  toBeCloseTo:(b,d=2)=>assert.ok(Math.abs(a-b)<10**(-d)/2,`expected ${a} near ${b}`),
  toBeNull:()=>assert.strictEqual(a,null),
  toBeUndefined:()=>assert.strictEqual(a,undefined),
  toBeGreaterThan:b=>assert.ok(a>b),
  toBeGreaterThanOrEqual:b=>assert.ok(a>=b),
  toBeLessThan:b=>assert.ok(a<b),
  toBeLessThanOrEqual:b=>assert.ok(a<=b),
  toHaveLength:b=>assert.strictEqual(a.length,b),
});
