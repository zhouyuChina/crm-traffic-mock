import { renderControlerResult } from './controler.template.js';

describe('renderControlerResult', () => {
  it('操作成功应返回 "OK"', () => {
    expect(renderControlerResult('dial', true)).toBe('OK');
  });

  it('操作失败应返回包含 action 的错误信息', () => {
    const result = renderControlerResult('dial', false);
    expect(result).toContain('ERROR');
    expect(result).toContain('dial');
  });

  it('不同 action 的错误信息应包含对应的 action 名', () => {
    expect(renderControlerResult('hangup', false)).toContain('hangup');
    expect(renderControlerResult('transfer', false)).toContain('transfer');
  });
});
