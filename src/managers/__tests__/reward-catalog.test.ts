import {parseRewardCatalog,rewardCatalogRows} from '../reward-catalog';
const tea={id:'tea',name:'Tea',pointCost:20,inventory:3,occurrence:'rare',imageUrl:'tea.png'};
test('reordering and editing stock preserves reward identity and custom properties',()=>{
 const result=parseRewardCatalog('Tea -25 | 2\nTrip -100',rewardCatalogRows(['Trip -5000'],[tea]));
 expect(result).toEqual({wishes:['Trip -100'],rewards:[{...tea,pointCost:25,inventory:2}]});
});
test('renaming a reward in place preserves its ID; removing lines removes the item',()=>{
 const original=rewardCatalogRows(['Trip -5000'],[tea]);
 expect(parseRewardCatalog('Trip -5000\nGreen tea -25 | 3',original).rewards[0]).toEqual({...tea,name:'Green tea',pointCost:25});
 expect(parseRewardCatalog('',original)).toEqual({wishes:[],rewards:[]});
});
test('new finite rewards, unlimited stock, plain wishes and decimal costs are accepted',()=>{
 const result=parseRewardCatalog('Future trip\nWalk -2.5\nCoffee -10 | 2\nBook -15 | -1',[]);
 expect(result.wishes).toEqual(['Future trip','Walk -2.5']);expect(result.rewards.map(r=>[r.name,r.pointCost,r.inventory])).toEqual([['Coffee',10,2],['Book',15,-1]]);
});
test.each(['Tea -0 | 3','Tea -10 | -2','Tea -10 | 1.5','Tea -10 | abc','Tea | 3','Tea -10 | 99999999999999999'])('invalid reward line %s cannot be saved',(line: string)=>expect(()=>parseRewardCatalog(line,[])).toThrow());
