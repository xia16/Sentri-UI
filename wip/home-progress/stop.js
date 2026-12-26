// Up next reads only the worker's current stop. The published standup remains
// a separate recording. Recompute phrases whenever a stop is resumed so a
// resolved repair, completed pass or changed assignment is never replayed.
function stopParts(v){
  if(!v || v.done || P.room(v.code)?.locked)return [];
  const jobs=v.jobs.filter(t=>!t.done);
  const walk=v.walk&&!closedWalk(v.walk)?v.walk:null;
  if(!jobs.length&&!walk)return [];
  const place=P.room(v.code).name;
  const hour=Number(v.time.slice(0,2));
  const parts=[v.repeat?'Return to '+place+' at '+(hour%12||12)+v.time.slice(2)+(hour>=12?' PM.':' AM.'):
    place+(v.when?', '+v.when.toLowerCase():'')+'.'];
  if(v.needsCover)parts.push('Cover needed.');
  else if(v.taken)parts.push('You are covering this stop.');
  const current=jobs.find(t=>progressOf(t));
  if(current){
    const remaining=leftOf(current).length;
    if(!remaining)parts.push('Review the results for '+current.name.toLowerCase()+'.');
    else{
      const unit=['process','farrow'].includes(current.kind)?'litter':current.kind==='vac'?'pig':'sow';
      parts.push('Resume '+current.name.toLowerCase()+'.',remaining+' '+unit+(remaining===1?'':'s')+' remaining.');
    }
  }else if(jobs.length){
    const together=jobs.length===2&&jobs.every(j=>j.by.join()===jobs[0].by.join())&&jobs[0].kind==='heat'&&jobs[1].kind==='breed';
    for(const t of together?[jobs[0]]:jobs){
      const peers=t.by.filter(n=>n!=='You');
      parts.push((together?'Heat check and breeding':t.name)+(peers.length?' with '+peers.join(' and '):'')+'.');
    }
  }else if(!walk.done)parts.push('Room walk.');
  if(walk){
    const open=openItems(walk),has=k=>open.some(i=>i.kind===k),prep=v.brief?.room;
    const fix=open.find(i=>i.kind==='wrench');
    if(fix){
      if(prep&&(!v.brief.roomIcon||v.brief.roomIcon==='wrench'))parts.push(prep.split('. ')[0].replace(/\.$/,'').replace('B09','B nine').replace('A02','A two')+'.');
      else if(/Drinker|Gate/.test(fix.name))parts.push('Bring the repair kit.');
      else if(!has('dose')||walk.done)parts.push(fix.name+'.');
    }
    if(has('dose'))parts.push('Bring the treatment kit.');
    if(has('feed') && v.brief?.roomIcon==='feed')parts.push('Check the individual adjustments before changing the feed.');
    if(!walk.done&&v.brief?.insight)parts.push(v.brief.insight);
    if(!jobs.length&&walk.done){
      if(has('feed')&&v.brief?.roomIcon!=='feed')parts.push('Feed adjustment still open.');
      if(has('ruler'))parts.push('Backfat sample still open.');
    }
  }
  return parts;
}
function stopText(v){return stopParts(v).join(' ')}
let stopPlayer, stopVisitId, stopPlan, stopScript;
function isStopPlaying(v){return !!v && !!stopPlayer?.playing && stopPlan===P && stopVisitId===v.id}
function silenceStop(){if(stopPlayer?.playing)stopPlayer.pause()}
function syncStopButton(audio){
  const button=document.querySelector('[data-go="playStop"]');
  if(!button)return;
  const iconName=audio.playing?'pause':'play';
  if(button.dataset.playback!==iconName){
    button.dataset.playback=iconName;
    button.innerHTML=icon(iconName,20);
    button.setAttribute('aria-label',audio.playing?'Pause this stop':'Play this stop');
  }
  if(audio.error)announce('Audio unavailable. Read the next stop on the map.');
}
function toggleStop(v){
  if(player.playing)player.pause();
  const parts=stopParts(v), script=parts.join(' ');
  if(!script){silenceStop();return}
  if(!stopPlayer)stopPlayer=new BriefTransport(syncStopButton);
  if(stopPlan!==P||stopVisitId!==v.id||stopScript!==script){
    stopPlan=P;stopVisitId=v.id;stopScript=script;
    stopPlayer.load(parts.map(text=>({text})),narration,lengths);
  }
  stopPlayer.toggle();
}
