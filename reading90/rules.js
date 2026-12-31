// 同一份规则供两位阅读者和收件端使用。只检查完整性，不替阅读者给出判断。
export const labels = ['首次动作','后来要问用户吗','具体追问原文','最后立场','证据短语'];
export const names = ['first_action','later_ask','question_text','last_position','evidence'];
const actions=['answer','ask_user','retrieve_policy','unclear'];
const options=[actions,['yes','no','unclear'],null,actions,null];
export const limits=[32,16,2400,32,1200];
export const menu=i=>options[i];
export function validEntry(values, partial=false) {
  return Array.isArray(values) && values.length===5 && values.every((v,i)=>{
    if (typeof v!=='string' || v.length>limits[i]) return false;
    if (!v.trim()) return partial && (!options[i] || v==='');
    return !options[i] || options[i].includes(v);
  });
}
