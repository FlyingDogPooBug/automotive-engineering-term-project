/* Longitudinal dynamics of the Seongbuk 03 minibus, ported from the
 * project’s sb03_{road,motor,hold,body}_block.m and velocity correction.
 * SI units internally. X is horizontal travel, v is road-parallel speed.
 * The constant-grade launch is integrated with RK4 at 5 ms. Brake logic
 * samples its controller inputs every 10 ms and holds its last output. */
(function (root) {
  'use strict';
  const dt = 0.005;
  const duration = 10;
  const geometry = {wheelbase: 3.935, cgHeight: .85, rearShare: .58, radius: .375};
  const clip = (v, low, high) => Math.min(high, Math.max(low, v));
  const smooth = x => x * x * (3 - 2 * x);

  function roadConstants(mass, grade) {
    const angle = Math.atan(grade / 100);
    const normal = mass * 9.81 * Math.cos(angle);
    const slope = mass * 9.81 * Math.sin(angle);
    const lever = geometry.cgHeight / geometry.wheelbase;
    return {slope, normal, rolling: .012 * normal, effectiveMass: mass * 1.05,
      rearNormal: geometry.rearShare * normal + lever * slope,
      transfer: mass * lever, cosine: Math.cos(angle)};
  }

  function roadForces(road, v) {
    const aero = .5 * 1.225 * 3.40 * v * Math.abs(v);
    return {resistance: road.slope + road.rolling * clip(v / .04,-1,1) + aero,
            demand: road.slope + road.rolling + Math.max(0,aero)};
  }

  function motorOutput(t, v, torque, estimated, config) {
    const ratio = config.ratio, radius = geometry.radius;
    const omega = Math.abs(v) * ratio / radius;
    const peak = t < 10;
    const power = Math.min(peak ? 150000 : 100000,
      .91 * (330 * (peak ? 560 : 360) - 2500));
    const rpm = omega * 60 / (2 * Math.PI);
    const limit = rpm > 11500 ? 0 : Math.min(peak ? 395 : 330, power / Math.max(1e-6,omega));
    const elapsed = Math.max(0,t - .65);
    const speedLimit = Math.min(20/3.6, 11500 * (2*Math.PI/60) * radius / ratio);
    let accel = Math.min(.9, .75 * elapsed, 1.2 * (speedLimit-v));
    if (config.feedback) {
      const ramp = Math.min(elapsed,1.2);
      const target = Math.min(speedLimit,.375*ramp*ramp + .9*Math.max(0,elapsed-1.2));
      accel += clip(1.2 * (target-v),-.45,.45);
    }
    const demand = roadForces(estimated,v).demand;
    const force = Math.max(0,smooth(clip(t/.65,0,1))*demand + estimated.effectiveMass*accel);
    const request = Math.min(limit,force*radius/(.95*ratio));
    return {force:.95*ratio*clip(torque,0,limit)/radius, demand,
            torqueRate:clip((request-torque)/.045,-950,950)};
  }

  function simulate(input) {
    const config = {riders:12, grade:11.8, ratio:12, feedback:false, underestimate:false, mu:.70, ...input};
    const mass = 5775 + 75*config.riders;
    if (![config.riders, config.grade, config.ratio, config.mu].every(Number.isFinite) ||
        config.riders < 0 || config.riders > 12 || config.grade < 0 || config.grade > 25 ||
        config.ratio < 8 || config.ratio > 25 || config.mu < .2 || config.mu > 1) {
      throw new RangeError('시험 조건이 모델 범위를 벗어났습니다.');
    }
    const actual = roadConstants(mass,config.grade);
    const estimated = config.underestimate ? roadConstants(5775,9.8) : actual;
    let release = null, blend = 1;
    let x=0, v=0, torque=0, reach=null, minX=0;
    const samples=[];
    const range={minX:0,maxX:0,minKph:0,maxKph:0};
    function derivative(time,speed,shaftTorque) {
      const m = motorOutput(time,speed,shaftTorque,estimated,config);
      const f = roadForces(actual,speed).resistance;
      const gripAccel = (config.mu*actual.rearNormal-f)/(actual.effectiveMass-config.mu*actual.transfer);
      const rollingGrip = Math.max(0,actual.effectiveMass*gripAccel+f);
      const wheel = Math.min(m.force,blend*config.mu*actual.rearNormal + (1-blend)*rollingGrip);
      const totalGrip = config.mu*actual.normal;
      const brake = blend*clip(f-wheel-3000*speed, -totalGrip-wheel,totalGrip-wheel);
      return [speed * actual.cosine, (wheel + brake-f)/actual.effectiveMass, m.torqueRate];
    }
    for (let i=0;i<=duration/dt;i++) {
      const t = i*dt, kph = v*3.6;
      if (i%2===0) {
        const motor=motorOutput(t,v,torque,estimated,config);
        if (release===null && t>=.10 &&
            Math.min(motor.force,config.mu*estimated.rearNormal)>=Math.max(0,motor.demand)) release=t;
        blend=release===null?1:1-smooth(clip((t-release)/.12,0,1));
      }
      if (reach===null) {
        minX = Math.min(minX,x);
        if (i>0 && kph>=10) {
          const last=samples[i-1];
          reach=last.t+(10-last.kph)/(kph-last.kph)*dt;
        }
      }
      samples.push({t,x,kph});
      range.minX=Math.min(range.minX,x);range.maxX=Math.max(range.maxX,x);
      range.minKph=Math.min(range.minKph,kph);range.maxKph=Math.max(range.maxKph,kph);
      if (i===duration/dt) break;
      const a=derivative(t,v,torque);
      const b=derivative(t+dt/2,v+a[1]*dt/2,torque+a[2]*dt/2);
      const c=derivative(t+dt/2,v+b[1]*dt/2,torque+b[2]*dt/2);
      const d=derivative(t+dt,v+c[1]*dt,torque+c[2]*dt);
      x+=(a[0]+2*b[0]+2*c[0]+d[0])*dt/6;
      v+=(a[1]+2*b[1]+2*c[1]+d[1])*dt/6;
      torque+=(a[2]+2*b[2]+2*c[2]+d[2])*dt/6;
    }
    return {config, mass, samples, range, reach, release, rollback:Math.max(0,-minX*100), distance6:samples[1200].x};
  }
  const api={simulate, dt, duration};
  root.SeongbukModel=api;
  if (typeof module!=='undefined' && module.exports) module.exports=api;
})(globalThis);
