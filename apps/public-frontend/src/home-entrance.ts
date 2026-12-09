type Phase='idle'|'approach'|'reveal';
type Options={reducedMotion:()=>boolean;phase:(phase:Phase)=>void;approach:()=>void;arrive:()=>void;finish:()=>void;setTimer?:(callback:()=>void,ms:number)=>unknown;clearTimer?:(id:unknown)=>void};

/** One entrance journey at a time; navigation/unmount can cancel every pending callback. */
export function homeEntrance(options:Options){
  const schedule=options.setTimer??((callback,ms)=>setTimeout(callback,ms));
  const clear=options.clearTimer??(id=>clearTimeout(id as ReturnType<typeof setTimeout>));
  let timers:unknown[]=[],active=false,arrived=false,disposed=false;
  function finish(){for(const timer of timers)clear(timer);timers=[];if(active){active=false;options.phase('idle');options.finish();}}
  function arrive(){if(arrived)return;arrived=true;options.arrive();}
  return {
    start(){if(active||disposed)return;active=true;arrived=false;if(options.reducedMotion()){arrive();finish();return;}options.phase('approach');options.approach();timers.push(schedule(()=>{if(!active||disposed)return;options.phase('reveal');arrive();},850));timers.push(schedule(finish,1600));},
    skip(){if(!active||disposed)return;arrive();finish();},
    cancel:finish,
    dispose(){finish();disposed=true;},
  };
}
