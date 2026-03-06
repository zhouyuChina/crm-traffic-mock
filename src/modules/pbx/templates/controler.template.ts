/**
 * 生成通话控制操作响应（模拟 PBX cont_controler 响应）
 */
export function renderControlerResult(
  action: string,
  success: boolean,
): string {
  if (success) {
    return 'OK';
  }
  return `ERROR: ${action} failed`;
}
