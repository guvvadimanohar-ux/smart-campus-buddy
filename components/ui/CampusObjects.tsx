'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export default function CampusObjects() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true, powerPreference:'low-power' }); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
    node.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35,1,.1,50);
    camera.position.set(0,1,9); camera.lookAt(0,0,0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const reflection = pmrem.fromScene(room,0);
    scene.environment = reflection.texture;
    room.dispose(); pmrem.dispose();
    const stack = new THREE.Group(); scene.add(stack);
    const geometry = new THREE.BoxGeometry(1,1,1);
    const palette = ['#6686ff','#f6c87e','#9d8de4','#f6f1e6','#313d6c'];
    const materials = palette.map(color=>new THREE.MeshStandardMaterial({color, metalness:.18, roughness:.31}));
    function box(parent: THREE.Group, dims:number[], pos:number[], color:number) {
      const mesh=new THREE.Mesh(geometry,materials[color]);mesh.scale.set(dims[0],dims[1],dims[2]);mesh.position.set(pos[0],pos[1],pos[2]);parent.add(mesh);
    }
    [0,1,2].forEach((n)=>{
      const book=new THREE.Group();book.position.y=n*.36-.88;book.rotation.y=n*.24-.4;
      box(book,[2.65,.22,1.72],[0,0,0],3);
      for(const y of [-.14,.14])box(book,[2.8,.07,1.8],[0,y,0],n);
      box(book,[.10,.32,1.8],[-1.35,0,0],n);stack.add(book);
    });
    const cap=new THREE.Group();cap.position.set(.22,.95,0);cap.rotation.y=-.3;cap.rotation.z=-.12;
    box(cap,[1,.55,1],[0,0,0],4);box(cap,[2.1,.12,2.1],[0,.32,0],0);
    box(cap,[.06,.55,.06],[.96,.05,.85],1);stack.add(cap);
    scene.add(new THREE.HemisphereLight(0xffffff,0x7b81c1,2));
    const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,5,3);scene.add(light);
    let px=0,py=0;
    function point(e:PointerEvent){const rect=node!.getBoundingClientRect();px=(e.clientX-rect.left)/rect.width-.5;py=(e.clientY-rect.top)/rect.height-.5;}
    function reset(){px=0;py=0;}
    node.addEventListener('pointermove',point);node.addEventListener('pointerleave',reset);
    const resize=new ResizeObserver(()=>{renderer.setSize(node.clientWidth,node.clientHeight);camera.aspect=node.clientWidth/Math.max(1,node.clientHeight);camera.updateProjectionMatrix();});resize.observe(node);
    renderer.setAnimationLoop((ms)=>{const t=ms*.00055;stack.rotation.set(.27+py*.23,.42+Math.sin(t)*.32+px*.45,-.08);stack.position.y=Math.sin(t)*.14;renderer.render(scene,camera);});
    return ()=>{resize.disconnect();node.removeEventListener('pointermove',point);node.removeEventListener('pointerleave',reset);renderer.setAnimationLoop(null);geometry.dispose();materials.forEach(m=>m.dispose());reflection.dispose();renderer.dispose();renderer.domElement.remove();};
  },[]);
  return <div className="scene-canvas" ref={host} aria-hidden />;
}
