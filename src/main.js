import * as THREE from 'three';
import { createClient } from '@supabase/supabase-js';
import './style.css';

const $ = (id) => document.getElementById(id);
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab8cc);
scene.fog = new THREE.Fog(0x9ab8cc, 65, 180);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 300);
const renderer = new THREE.WebGLRenderer({canvas:$('game'), antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x526044, 2));
const sun = new THREE.DirectionalLight(0xfff0d7, 3.2);
sun.position.set(-25, 45, -15); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);

const mat = (color, roughness=.8, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const grass = mat(0x527b48), road = mat(0x252a31), line = mat(0xf1eee2), red = mat(0xe63830,.35,.55), black = mat(0x11151b,.5), glass = new THREE.MeshStandardMaterial({color:0x14283a,roughness:.2,metalness:.4});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(240,240),grass); ground.rotation.x=-Math.PI/2; ground.position.y=-.12; ground.receiveShadow=true; scene.add(ground);

function ellipseRing(rx, rz, width, material, y=0) {
  const shape = new THREE.Shape();
  shape.absellipse(0,0,rx,rz,0,Math.PI*2,false,0);
  const hole = new THREE.Path(); hole.absellipse(0,0,rx-width,rz-width,0,Math.PI*2,true,0); shape.holes.push(hole);
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape,100),material);
  mesh.rotation.x=-Math.PI/2; mesh.position.y=y; mesh.receiveShadow=true; scene.add(mesh); return mesh;
}
ellipseRing(48,32,12,road,0);
ellipseRing(48,32,.35,line,.015);
ellipseRing(36,20,.25,line,.02);
const curbMat = mat(0xf0f0eb);
for(let i=0;i<100;i++){
  const a=i/100*Math.PI*2;
  for(const [rx,rz] of [[48,32],[36,20]]){
    const curb = new THREE.Mesh(new THREE.BoxGeometry(2.5,.18,.65),i%2?red:curbMat);
    curb.position.set(Math.cos(a)*rx,.12,Math.sin(a)*rz);
    curb.rotation.y=-Math.atan2(Math.cos(a)*rz,Math.sin(a)*rx);
    curb.castShadow=true; scene.add(curb);
  }
}
// Start/finish gantry and scenery
const gantry = new THREE.Group();
const postMat=mat(0x171c25,.4,.4);
for(const x of [-7,7]){const p=new THREE.Mesh(new THREE.BoxGeometry(.5,6,.5),postMat);p.position.set(x,3,-32);gantry.add(p);}
const beam=new THREE.Mesh(new THREE.BoxGeometry(14,.55,.65),postMat);beam.position.set(0,5.8,-32);gantry.add(beam);scene.add(gantry);
for(let i=0;i<34;i++){
  const a=i/34*Math.PI*2, x=Math.cos(a)*59, z=Math.sin(a)*43;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25,.35,2.4,7),mat(0x65462e));trunk.position.set(x,1.1,z);scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(2,5,7),mat(i%2?0x28583b:0x356a43));crown.position.set(x,4.2,z);crown.castShadow=true;scene.add(crown);
}

const car=new THREE.Group();
const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.15,.62,4.1),red);chassis.position.y=.9;chassis.castShadow=true;car.add(chassis);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.72,1.9),glass);cabin.position.set(0,1.55,-.25);cabin.castShadow=true;car.add(cabin);
const roof=new THREE.Mesh(new THREE.BoxGeometry(1.58,.12,1.75),black);roof.position.set(0,1.92,-.25);car.add(roof);
const hood=new THREE.Mesh(new THREE.BoxGeometry(1.9,.12,1.1),red);hood.position.set(0,1.23,-1.35);car.add(hood);
for(const x of [-1,1]) for(const z of [-1.35,1.35]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,16),black);wheel.rotation.z=Math.PI/2;wheel.position.set(x*1.08,.55,z);wheel.castShadow=true;car.add(wheel);
}
for(const x of [-.68,.68]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.38,.18,.08),mat(0xfff0bd,.25));lamp.position.set(x,1.05,-2.08);car.add(lamp);}
car.position.set(0,0,-26);scene.add(car);

const cones=[];
for(let i=0;i<12;i++){
  const a=(i/12)*Math.PI*2+.18;
  const cone=new THREE.Mesh(new THREE.ConeGeometry(.65,1.6,12),mat(0xff7b24,.5));
  cone.position.set(Math.cos(a)*42,.8,Math.sin(a)*26);cone.castShadow=true;scene.add(cone);cones.push(cone);
}
const keys={}; let running=false, speed=0, heading=0, elapsed=0, last=performance.now(), best=Infinity, lapStart=0, lap=0;
const maxSpeed=48;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function bindHold(id,key){const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();keys[key]=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>keys[key]=false));}
bindHold('gas','w');bindHold('brake','s');bindHold('left','a');bindHold('right','d');
function fmt(ms){const m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60, milli=Math.floor(ms%1000);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(milli).padStart(3,'0')}`;}
function showToast(t){$('toast').textContent=t;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600);}
async function saveLap(time){
  if(db){const {error}=await db.from('race_results').insert({player_name:'Piloto TERO',lap_ms:Math.round(time),track:'Circuito Nacional'});if(error)console.warn('Supabase:',error.message);}
}
async function loadBest(){
  if(!db)return;
  const {data,error}=await db.from('race_results').select('lap_ms').eq('track','Circuito Nacional').order('lap_ms',{ascending:true}).limit(1);
  if(!error&&data?.length){best=data[0].lap_ms;$('best').textContent=fmt(best);}
}
$('start').addEventListener('click',()=>{running=true;elapsed=0;lapStart=performance.now();$('intro').classList.add('hidden');showToast('¡A FONDO! Completa una vuelta.');});
function update(dt,now){
  if(running){
    const accel=keys.w||keys.arrowup, brake=keys.s||keys.arrowdown;
    if(accel)speed=Math.min(maxSpeed,speed+dt*26);else speed=Math.max(0,speed-dt*9);
    if(brake)speed=Math.max(-12,speed-dt*38);
    const steer=(keys.a||keys.arrowleft?1:0)-(keys.d||keys.arrowright?1:0);
    heading+=steer*dt*(.65+Math.abs(speed)/maxSpeed*1.35)*(speed<0?-1:1);
    car.rotation.y=heading;
    car.position.x-=Math.sin(heading)*speed*dt;
    car.position.z-=Math.cos(heading)*speed*dt;
    // Keep the car on the circuit.
    const radius=Math.sqrt((car.position.x/42)**2+(car.position.z/26)**2);
    if(radius>1.12){speed*=.94;car.position.x*=.997;car.position.z*=.997;}
    // Crossing the finish line at the north of the circuit.
    if(car.position.z < -29 && car.position.z > -34 && car.position.x>-6 && car.position.x<6 && speed>5 && now-lapStart>8000){
      const lapTime=now-lapStart;lapStart=now;lap++;
      if(lapTime<best){best=lapTime;$('best').textContent=fmt(best);showToast('¡NUEVO RÉCORD! '+fmt(best));}
      else showToast('VUELTA '+lap+' · '+fmt(lapTime));
      saveLap(lapTime);
    }
    elapsed=now-lapStart;$('timer').textContent=fmt(elapsed);
    $('speed').textContent=Math.round(Math.abs(speed)*3.6);
  }
  const behind=new THREE.Vector3(Math.sin(heading)*12,8,Math.cos(heading)*12);
  const target=car.position.clone().add(behind);camera.position.lerp(target,.08);
  camera.lookAt(car.position.x,car.position.y+1,car.position.z);
}
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;update(dt,now);renderer.render(scene,camera);}
requestAnimationFrame(animate);
loadBest();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
