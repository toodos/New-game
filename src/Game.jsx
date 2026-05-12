import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { MONSTERS, GAME_WIDTH, GAME_HEIGHT, DROP_LINE } from './constants';

export default function Game() {
  const sceneRef = useRef(null);
  const engineRef = useRef(null);
  const requestRef = useRef(null);
  
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [level, setLevel] = useState(1);
  const [nextMonster, setNextMonster] = useState(MONSTERS[Math.floor(Math.random() * 3)]);
  
  // State for rendering bodies via React DOM
  const [bodiesState, setBodiesState] = useState([]);

  useEffect(() => {
    // 1. Setup Matter.js Engine and World
    const engine = Matter.Engine.create();
    engineRef.current = engine;

    // 2. Create Boundaries (Walls and Floor)
    const wallOptions = {
      isStatic: true,
      render: { visible: false }
    };
    
    const ground = Matter.Bodies.rectangle(GAME_WIDTH / 2, GAME_HEIGHT + 25, GAME_WIDTH, 50, wallOptions);
    const leftWall = Matter.Bodies.rectangle(-25, GAME_HEIGHT / 2, 50, GAME_HEIGHT, wallOptions);
    const rightWall = Matter.Bodies.rectangle(GAME_WIDTH + 25, GAME_HEIGHT / 2, 50, GAME_HEIGHT, wallOptions);
    
    Matter.World.add(engine.world, [ground, leftWall, rightWall]);

    // 3. Collision Events (Merging Logic)
    Matter.Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach((collision) => {
        const bodyA = collision.bodyA;
        const bodyB = collision.bodyB;

        if (bodyA.label === 'monster' && bodyB.label === 'monster') {
          if (bodyA.monsterId === bodyB.monsterId) {
            const currentId = bodyA.monsterId;
            if (currentId < MONSTERS.length - 1) {
              const nextMonsterDef = MONSTERS[currentId + 1];
              
              Matter.World.remove(engine.world, [bodyA, bodyB]);
              setScore((s) => s + nextMonsterDef.points);

              const midX = (bodyA.position.x + bodyB.position.x) / 2;
              const midY = (bodyA.position.y + bodyB.position.y) / 2;

              const newMonster = createMonsterBody(midX, midY, nextMonsterDef);
              Matter.World.add(engine.world, newMonster);
              
              setScore((currentScore) => {
                 if (currentScore > level * 1000) {
                     setLevel(l => l + 1);
                 }
                 return currentScore;
              });
            }
          }
        }
      });
    });

    // 4. Run the Engine
    Matter.Runner.run(engine);

    // 5. Sync physics state to React State for DOM rendering
    const syncState = () => {
      if (engineRef.current) {
        const bodies = Matter.Composite.allBodies(engineRef.current.world).filter(b => b.label === 'monster');
        const renderedBodies = bodies.map(b => ({
          id: b.id,
          x: b.position.x,
          y: b.position.y,
          angle: b.angle,
          radius: b.circleRadius,
          texture: b.render.sprite.texture,
        }));
        setBodiesState(renderedBodies);
      }
      requestRef.current = requestAnimationFrame(syncState);
    };
    
    requestRef.current = requestAnimationFrame(syncState);

    // Cleanup
    return () => {
      cancelAnimationFrame(requestRef.current);
      Matter.Engine.clear(engine);
    };
  }, []);

  const createMonsterBody = (x, y, monsterDef) => {
    return Matter.Bodies.circle(x, y, monsterDef.radius, {
      label: 'monster',
      monsterId: monsterDef.id,
      restitution: 0.3,
      friction: 0.5,
      render: {
        sprite: {
          texture: monsterDef.texture,
        }
      }
    });
  };

  const handleDrop = (e) => {
    if (gameOver) return;
    
    const rect = sceneRef.current.getBoundingClientRect();
    let dropX = e.clientX - rect.left;
    
    const r = nextMonster.radius;
    dropX = Math.max(r, Math.min(dropX, GAME_WIDTH - r));

    const body = createMonsterBody(dropX, DROP_LINE, nextMonster);
    Matter.World.add(engineRef.current.world, body);

    const nextIdx = Math.floor(Math.random() * Math.min(4, level + 1));
    setNextMonster(MONSTERS[nextIdx]);

    setTimeout(checkGameOver, 2000);
  };

  const checkGameOver = () => {
    if (!engineRef.current) return;
    const bodies = Matter.Composite.allBodies(engineRef.current.world);
    const isOver = bodies.some(b => b.label === 'monster' && b.position.y < DROP_LINE && Math.abs(b.velocity.y) < 0.5);
    if (isOver) {
      setGameOver(true);
    }
  };

  const restartGame = () => {
    Matter.World.clear(engineRef.current.world);
    Matter.Engine.clear(engineRef.current);
    
    const wallOptions = { isStatic: true, render: { visible: false } };
    Matter.World.add(engineRef.current.world, [
      Matter.Bodies.rectangle(GAME_WIDTH / 2, GAME_HEIGHT + 25, GAME_WIDTH, 50, wallOptions),
      Matter.Bodies.rectangle(-25, GAME_HEIGHT / 2, 50, GAME_HEIGHT, wallOptions),
      Matter.Bodies.rectangle(GAME_WIDTH + 25, GAME_HEIGHT / 2, 50, GAME_HEIGHT, wallOptions)
    ]);

    setScore(0);
    setLevel(1);
    setGameOver(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      {/* Header Info */}
      <div className="w-full max-w-[400px] flex justify-between items-center mb-4 text-white">
        <div className="glass-panel px-4 py-2 rounded-xl">
          <p className="text-sm opacity-80">Score</p>
          <p className="text-2xl font-bold tracking-wider">{score}</p>
        </div>
        
        <div className="glass-panel px-4 py-2 rounded-xl text-center">
          <p className="text-sm opacity-80">Level</p>
          <p className="text-2xl font-bold">{level}</p>
        </div>

        <div className="glass-panel px-4 py-2 rounded-xl flex flex-col items-center">
          <p className="text-sm opacity-80">Next</p>
          <div 
            className="w-10 h-10 mt-1 rounded-full overflow-hidden shadow-lg border-2 border-white/20"
            style={{ 
              backgroundImage: `url(${nextMonster.texture})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        </div>
      </div>

      {/* Game Container */}
      <div 
        className="relative rounded-2xl overflow-hidden glass-panel cursor-pointer shadow-2xl border-2 border-white/10" 
        style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
        onClick={handleDrop}
        ref={sceneRef}
      >
        {/* Drop Line Indicator */}
        <div 
          className="absolute border-b-2 border-red-400 border-dashed w-full opacity-50 z-0"
          style={{ top: DROP_LINE }}
        />
        
        {/* DOM Rendering of Monsters */}
        {bodiesState.map(body => (
          <div
            key={body.id}
            className="absolute shadow-xl border-2 border-white/10 rounded-full overflow-hidden"
            style={{
              width: body.radius * 2,
              height: body.radius * 2,
              left: body.x - body.radius,
              top: body.y - body.radius,
              transform: `rotate(${body.angle}rad)`,
              backgroundImage: `url(${body.texture})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              willChange: 'transform, left, top',
            }}
          />
        ))}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-50">
            <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-500 mb-2 drop-shadow-lg">Game Over!</h2>
            <p className="text-2xl mb-8 font-semibold text-white/90">Final Score: {score}</p>
            <button 
              onClick={(e) => { e.stopPropagation(); restartGame(); }}
              className="px-8 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 rounded-full font-black text-xl transition-all hover:scale-105 active:scale-95 shadow-xl border border-white/20 text-white"
            >
              PLAY AGAIN
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
