import { CallInfo } from '../../../common/types.js';

/** 无通话时的响应文本（繁体中文，与真实 PBX 一致） */
const NO_CALL_TEXT = '無任何通話記錄';

/**
 * 生成当前通话 HTML（模拟 PBX get_curcall_in / get_curcall_out 响应）
 */
export function renderCurcall(call: CallInfo | null): string {
  if (!call) {
    return NO_CALL_TEXT;
  }

  return `<table border="1">
<tr><th>分機</th><th>被叫號碼</th><th>通話時間</th><th>狀態</th></tr>
<tr><td align="center">${call.extension}</td><td align="center">${call.calledNumber}</td><td align="center">${call.duration}</td><td align="center">${call.status}</td></tr>
</table>`;
}
