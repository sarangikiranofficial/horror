"use strict";

const sound = (() => {
  let context;
  let master;
  let ambience=[];
  let ambienceGain;
  let rainBuffer;
  let rainGain;
  let muted=false;
  function unlock() {
    if (!context && window.AudioContext) {
      context=new AudioContext();
      master=context.createGain();
      master.gain.value=muted?0:.42;
      master.connect(context.destination);
      ambienceGain=context.createGain();
      ambienceGain.gain.value=0;
      ambienceGain.connect(master);
      ambience=[
        [110,"triangle",.45],[164.81,"sine",.33],[220.6,"sine",.21],[55,"sine",.31]
      ].map(([frequency,type,level])=>{
        const oscillator=context.createOscillator();
        oscillator.type=type;
        oscillator.frequency.value=frequency;
        const voice=context.createGain();
        voice.gain.value=level;
        oscillator.connect(voice).connect(ambienceGain);
        oscillator.start();
        return {oscillator,frequency};
      });
    }
    if(context?.state==="suspended") context.resume().catch(()=>{});
  }
  function tone(from,to,duration,volume,type="sine",delay=0) {
    if(!context||muted) return;
    const at=context.currentTime+delay;
    const oscillator=context.createOscillator();
    const gain=context.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(from,at);
    oscillator.frequency.exponentialRampToValueAtTime(to,at+duration);
    gain.gain.setValueAtTime(.001,at);
    gain.gain.exponentialRampToValueAtTime(volume,at+.012);
    gain.gain.exponentialRampToValueAtTime(.001,at+duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(at);
    oscillator.stop(at+duration+.02);
  }
  function play(name) {
    if(name==="step") tone(102,48,.09,.08,"triangle");
    if(name==="sneak") tone(98,55,.055,.027,"triangle");
    if(name==="npc") tone(86,38,.16,.14,"triangle");
    if(name==="door") tone(147,58,.40,.11,"sawtooth");
    if(name==="click") tone(300,170,.07,.06,"triangle");
    if(name==="water") {
      tone(420,225,.10,.08,"triangle");
      tone(570,260,.15,.06,"sine",.12);
      tone(440,195,.14,.05,"triangle",.23);
    }
    if(name==="washer") {
      tone(56,94,.62,.16,"triangle");
      tone(92,63,1.13,.12,"triangle",.56);
    }
    if(name==="good") {
      tone(425,510,.21,.12,"triangle");
      tone(635,740,.27,.1,"sine",.13);
    }
    if(name==="alert") {
      tone(170,55,.60,.21,"sawtooth");
      tone(208,80,.6,.1,"triangle",.12);
    }
    if(name==="return") {
      tone(520,362,.52,.12,"triangle");
      tone(420,298,.61,.14,"triangle",.38);
    }
  }
  function atmosphere(night,active) {
    if (!context) return;
    ambienceGain.gain.setTargetAtTime(active?(night?.24:.18):0,context.currentTime,.5);
    for(const {oscillator,frequency} of ambience) {
      oscillator.frequency.setTargetAtTime(night?frequency*.891:frequency,context.currentTime,1.2);
    }
  }
  function storm(active) {
    if(!context) return;
    if(active&&!rainBuffer) {
      rainBuffer=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
      const data=rainBuffer.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      const rain=context.createBufferSource();
      rain.buffer=rainBuffer;
      rain.loop=true;
      const filter=context.createBiquadFilter();
      filter.type="bandpass";
      filter.frequency.value=1400;
      filter.Q.value=.4;
      rainGain=context.createGain();
      rainGain.gain.value=0;
      rain.connect(filter).connect(rainGain).connect(master);
      rain.start();
    }
    if(rainGain) rainGain.gain.setTargetAtTime(active?.11:0,context.currentTime,.14);
  }
  function thunder() {
    if(!context||!rainBuffer||muted) return;
    const at=context.currentTime;
    const strike=context.createBufferSource();
    strike.buffer=rainBuffer;
    const filter=context.createBiquadFilter();
    filter.type="lowpass";
    filter.frequency.setValueAtTime(460,at);
    filter.frequency.exponentialRampToValueAtTime(65,at+2);
    const volume=context.createGain();
    volume.gain.setValueAtTime(.001,at);
    volume.gain.exponentialRampToValueAtTime(.55,at+.15);
    volume.gain.exponentialRampToValueAtTime(.001,at+2.4);
    strike.connect(filter).connect(volume).connect(master);
    strike.start(at);
    strike.stop(at+2.45);
    tone(55,29,1.7,.15,"sine",.09);
  }
  return {
    unlock,play,atmosphere,storm,thunder,
    toggle() {
      muted=!muted;
      unlock();
      if(master) master.gain.setTargetAtTime(muted?0:.42,context.currentTime,.04);
      return !muted;
    }
  };
})();

export { sound };
