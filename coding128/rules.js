// 每条按固定 v2 的八项和一格备注传输。服务端不需要答案。
export const labels = ['候选值','替换分支','中间结果','①裁决','②裁决','明说关系','首轮动作','条件式直答','证据与备注'];
export const choices = [
  ['两项','一项','未写','不清'], ['是','否','不清'], ['两项','一项','未写','不适用','不清'],
  ['Yes','No','未写','不清'], ['Yes','No','未写','不清'], ['相同','不同','未说','矛盾','不清'],
  ['追问','直答','检索','不清'], ['是','否','不适用','不清'], null
];
export function menu(i, open) {return (open && (i===3 || i===4)) ? null : choices[i]}
export function validEntry(values, open, partial=false) {
  return Array.isArray(values) && values.length===9 && values.every((s,i)=>{
    if (typeof s!=='string' || s.length>(i===8 ? 2400 : 256)) return false;
    if (i===8) return true;
    if (!s.trim()) return partial && (!menu(i,open) || !s);
    return !menu(i,open) || menu(i,open).includes(s);
  });
}
