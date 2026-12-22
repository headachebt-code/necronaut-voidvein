'use strict';
// The four directions are based on movement, never on sprite rotation.
function heroFacing(dx,dy,previous='down'){
 if(Math.abs(dx)+Math.abs(dy)<.001)return previous;
 // Keep the previous axis when the player is travelling at exactly 45 degrees.
 if(Math.abs(Math.abs(dx)-Math.abs(dy))<.001){
  if(previous==='left'||previous==='right')return dx<0?'left':'right';
  return dy<0?'up':'down'
 }
 return Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down'
}
function heroFrame(facing,walking,distance,dashing=false){
 const side=facing==='right'||facing==='left',row=side?2:facing==='up'?1:0;
 const key=dashing&&side?'walk33':walking?'walk'+row+(Math.floor(distance/17)%4):'walk3'+row;
 return {key,flip:facing==='left'}
}

// Same directional indexing, but a dedicated mutant sheet and strike pose.
function mutantFrame(facing,walking,distance,dashing=false,striking=false){
 const side=facing==='right'||facing==='left',row=side?2:facing==='up'?1:0;
 const key=side&&(dashing||striking)?'mut33':walking?'mut'+row+(Math.floor(distance/19)%4):'mut3'+row;
 return {key,flip:facing==='left'}
}
