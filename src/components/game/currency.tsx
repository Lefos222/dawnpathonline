import { currencyArt } from '@/lib/polished-assets';
export function Currency({kind='gold',amount}:{kind?:'gold'|'petals';amount:number|string}){
 return <span className={`game-currency currency-${kind}`} title={kind==='gold'?'Gold':'Red Petals'}><img src={currencyArt[kind]} alt={kind==='gold'?'Gold coins':'Red Petals'}/><span>{typeof amount==='number'?amount.toLocaleString():amount}</span></span>;
}