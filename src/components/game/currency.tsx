import { currencyArt } from '@/lib/polished-assets';
type Kind='gold'|'petals'|'hearts';
const names:Record<Kind,[string,string]>={gold:['Gold','Gold coins'],petals:['Red Petals','Red Petals'],hearts:['Hearts — skip mission timers','Hearts']};
export function Currency({kind='gold',amount}:{kind?:Kind;amount:number|string}){
 const [title,alt]=names[kind];
 return <span className={`game-currency currency-${kind}`} title={title}><img src={currencyArt[kind]} alt={alt}/><span>{typeof amount==='number'?amount.toLocaleString():amount}</span></span>;
}
