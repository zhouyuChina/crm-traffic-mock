import { renderCurcall } from './curcall.template.js';
import { CallInfo } from '../../../common/types.js';

describe('renderCurcall', () => {
  it('无通话时应返回繁体中文 "無任何通話記錄"', () => {
    const html = renderCurcall(null);
    expect(html).toBe('無任何通話記錄');
  });

  it('有通话时应返回 HTML 表格', () => {
    const call: CallInfo = {
      extension: '1001',
      calledNumber: '0912345678',
      duration: '00:01:23',
      status: '通話中',
    };
    const html = renderCurcall(call);

    expect(html).toContain('<table border="1">');
    expect(html).toContain('</table>');
  });

  it('表格应包含正确的表头', () => {
    const call: CallInfo = {
      extension: '1001',
      calledNumber: '0912345678',
      duration: '00:00:00',
      status: '振鈴',
    };
    const html = renderCurcall(call);

    expect(html).toContain('<th>分機</th>');
    expect(html).toContain('<th>被叫號碼</th>');
    expect(html).toContain('<th>通話時間</th>');
    expect(html).toContain('<th>狀態</th>');
  });

  it('被叫号码应在第二个 td 中（兼容 crm-backend extractCalledNumber）', () => {
    const call: CallInfo = {
      extension: '1001',
      calledNumber: '0402117300',
      duration: '00:00:05',
      status: '通話中',
    };
    const html = renderCurcall(call);

    // crm-backend 的 extractCalledNumber 解析逻辑：
    // 1. 匹配所有 <tr> 行
    // 2. 取第二行（跳过表头）
    // 3. 取第二个 <td> 的内容作为被叫号码
    const rows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi);
    expect(rows).not.toBeNull();
    expect(rows!.length).toBe(2); // 表头 + 数据行

    const dataRow = rows![1];
    const cells = dataRow.match(/<td[^>]*>([\s\S]*?)<\/td>/gi);
    expect(cells).not.toBeNull();
    expect(cells!.length).toBeGreaterThanOrEqual(2);

    // 第二个 td 应包含被叫号码
    const numberMatch = cells![1].match(/>([^<]+)</);
    expect(numberMatch).not.toBeNull();
    expect(numberMatch![1].trim()).toBe('0402117300');
  });

  it('td 应包含 align="center" 属性', () => {
    const call: CallInfo = {
      extension: '1001',
      calledNumber: '0912345678',
      duration: '00:00:00',
      status: '振鈴',
    };
    const html = renderCurcall(call);

    expect(html).toContain('align="center"');
  });
});
