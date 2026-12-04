import React, { useState, useEffect, useRef } from 'react';
import { CustomCursorClick } from '../components/CustomCursorClick';
import { CustomCursorImage } from '../components/CustomCursorImage';
import { Link , useSearchParams,useNavigate } from "react-router-dom";
import { getVictimbyId, EditVictimAPI, addVictimStats } from '../api/victim.js';
import { getMyHitEffects } from '../api/hitEffectAPI';
import SettingPopup from '../components/SettingPopup.jsx';
import FuneralPopup from '../components/FuneralPopup.jsx';

// Default per-weapon damage (weaponId -> { normal, crit }). Editable, persisted to localStorage.
const DEFAULT_DAMAGE = { 1: { normal: 1, crit: 10 }, 2: { normal: 2, crit: 15 } };

const BoxingRing = () => {

  const [searchParams, setSearchParams] = useSearchParams();
   const navigate = useNavigate();
   const Id = searchParams.get('id');


   useEffect(() => {
    if (!Id) {
      setVictim(null);
      return;
    }

    const fetchVictim = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const result = await getVictimbyId(Id);
        
        if (result.success) {
          // Backend returns { success, data: victim, msg }; the API helper
          // wraps that in another { success, data }, so unwrap twice.
          const v = result.data?.data ?? result.data;
          setVictim(v);
          // Override default face with a localStorage image if user saved one.
          if (v?.id) {
            const savedImage = localStorage.getItem(`victim_image_${v.id}`);
            if (savedImage) {
              setVictimImage(savedImage);
              setCurrentFace(savedImage);
            }
            // Load this victim's hit effects as popup messages
            const he = await getMyHitEffects();
            const all = he?.data?.data ?? [];
            const titles = all
              .filter((eff) => eff.victimId === v.id)
              .map((eff) => eff.title);
            setmessage(titles);
          }
        } else {
          setError('Failed to fetch victim data');
        }
      } catch (err) {
        setError('An error occurred while fetching data');
        console.error('Error fetching victim:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVictim();
  }, [Id]);

  const [Victim,setVictim] = useState({
    name : "bruh",
    reason : "bruh",
    hp : 300
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isClicked, setIsClicked] = useState(false);
  const [victimImage, setVictimImage] = useState(null); // localStorage face override
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [showFuneral, setShowFuneral] = useState(false);
  const hitsRef = useRef(0);          // hits accumulated this session, flushed in batches
  const deathCountedRef = useRef(false); // guard so one death counts once

  // Flush accumulated hits (+ optional deaths) to the backend stat counters.
  const flushStats = async (extraDeaths = 0) => {
    const hits = hitsRef.current;
    hitsRef.current = 0;
    if (Id && (hits > 0 || extraDeaths > 0)) {
      await addVictimStats(Id, { hits, deaths: extraDeaths });
    }
  };

  // Flush remaining hits when leaving the page.
  useEffect(() => {
    return () => { flushStats(0); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const BG = [
    "./images/BG-sun.jpg",
    "./images/dinner.jpg",
    "./images/night.jpg"
  ];
  const Face = [
    "./images/sigmaface.jpg",
    "./images/ooface.jpg",
    "./images/stupidface.jpg",
    "./images/ahface.jpg"
  ]
  const [FaceImage,setFaceImage] = useState();
  const [hp, setHp] = useState(300);
  const [maxhp , setMaxhp] = useState(300);
  const [currentFace, setCurrentFace] = useState(Face[0]);
  const [currentBG,setcurrentBG] = useState(BG[0]);
  const [face,setface] = useState('./images/blood0.PNG')
  const [popupMessage, setPopupMessage] = useState([]);
  const [weaponopen,setweaponopen] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });
  const [showPopup, setShowPopup] = useState(false);
  const [currentEffect,setcurremntEffect] = useState();
  const [hitcrit,sethitcrit] = useState(false);
  const [messages,setmessage] = useState([]);
   const healthPercentage = Math.max(0, (hp / maxhp) * 100);


  const weapons = [
    { id:1,
      name:"PunchingGlove",
      WeaponImage:"./images/punch.PNG",
      Effect1:"./images/punch1.PNG",
      Effect2:"./images/punch2.PNG",
      Effect3:"./images/punch3.PNG",
      EffectCrit:"./images/critpunch.PNG"},
      { id:2,
      name:"Katana",
      WeaponImage:"./images/katana.PNG",
      Effect1:"./images/katana1.PNG",
      Effect2:"./images/katana2.PNG",
      Effect3:"./images/katana3.PNG",
      EffectCrit:"./images/katanacrit.PNG"}
  ] 
  const [weapon, setWeapon] = useState(weapons[0].id);
  const [damageOpen, setDamageOpen] = useState(false);
  const [weaponDamage, setWeaponDamage] = useState(() => {
    try {
      const saved = localStorage.getItem('weapon_damage');
      return saved ? { ...DEFAULT_DAMAGE, ...JSON.parse(saved) } : DEFAULT_DAMAGE;
    } catch {
      return DEFAULT_DAMAGE;
    }
  });

  const updateDamage = (field, value) => {
    setWeaponDamage((prev) => {
      const cur = prev[weapon] || DEFAULT_DAMAGE[weapon] || { normal: 1, crit: 10 };
      const next = { ...prev, [weapon]: { ...cur, [field]: Math.max(0, Number(value) || 0) } };
      localStorage.setItem('weapon_damage', JSON.stringify(next));
      return next;
    });
  };

  

  

  const toggleWeapon = () =>{
    if(!weaponopen){
      setweaponopen(true);
    }else{
      setweaponopen(false);
    }
  }

  const handleCircleClick = (e) => {

    hitsRef.current += 1; // count this hit for stats
    setCurrentFace(victimImage || Face[3]);
    setIsClicked(true)
  
    const randomMessage = messages.length
      ? messages[Math.floor(Math.random() * messages.length)]
      : '';

    if (randomMessage) {
      const randomX = Math.random() * (window.innerWidth);
      const randomY = Math.random()*300 +350;

      const newPopup = {
        id: Date.now() + Math.random(), // Unique ID
        msg: randomMessage,
        x: randomX,
        y: randomY
      };

      setPopupMessage(prev => {
        const next = prev.length > 20 ? prev.slice(1) : prev;
        return [...next, newPopup];
      });

      setTimeout(() => {
        setPopupMessage(prev => prev.filter(popup => popup.id !== newPopup.id));
      }, 5000);
    }

    setTimeout(() => {
      setIsClicked(false)
    }, 200);

    setShowPopup(true);
    const dmg = weaponDamage[weapon] || DEFAULT_DAMAGE[weapon] || { normal: 1, crit: 10 };
    const crit = Math.round(Math.random()*10)
    if(crit <= 1){
      setHp(prev => Math.max(0, prev - dmg.crit));
      sethitcrit(true);
    }else{
      setHp(prev => Math.max(0, prev - dmg.normal));
      sethitcrit(false);
    }
     setTimeout(() => {
    if(healthPercentage > 60){
      setCurrentFace(victimImage || Face[0]);
      setcurrentBG(BG[0])
    }else if(healthPercentage > 30){
      setCurrentFace(victimImage || Face[1]);
      setcurrentBG(BG[1])
      setface('./images/blood2.PNG')
    }else{
      setCurrentFace(victimImage || Face[2]);
      setcurrentBG(BG[2])
      setface('./images/blood1.PNG')
    }
    }, 200);
  };

  // Show funeral popup when HP reaches 0; count one death (once per death).
  useEffect(() => {
    if (hp <= 0 && !deathCountedRef.current) {
      deathCountedRef.current = true;
      setShowFuneral(true);
      flushStats(1);
    } else if (hp > 0) {
      deathCountedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hp]);

  // Save edits from the in-ring edit popup
  const handleEditSave = async (data) => {
    if (data.id) {
      await EditVictimAPI(data.id, {
        name: data.name,
        reason: data.reason,
        hp: data.hp ?? Victim?.hp ?? 100,
      });
      setVictim((prev) => ({ ...prev, name: data.name, reason: data.reason }));
      const savedImage = localStorage.getItem(`victim_image_${data.id}`);
      setVictimImage(savedImage);
      if (savedImage) setCurrentFace(savedImage);
      // Refresh popup messages with the (possibly edited) hit effects
      const he = await getMyHitEffects();
      const all = he?.data?.data ?? [];
      setmessage(all.filter((eff) => eff.victimId === data.id).map((eff) => eff.title));
    }
  };

  const handleWeaponChange = (e) => {
    setWeapon(parseInt(e.target.value));
    console.log('Selected weapon ID:', e.target.value);
  };

  const currentWeapon = weapons.find(w => w.id === weapon);

  const getHealthColor = () => {
    if (healthPercentage > 60) return 'bg-green-400';
    if (healthPercentage > 30) return 'bg-yellow-400';
    return 'bg-red-500';
  };

  return (
    <div >
      
    <CustomCursorClick 
      cursorImage1={currentWeapon.Effect1}
      cursorImage2={currentWeapon.Effect2}
      cursorImage3={currentWeapon.Effect3}
      cursorImagecrit={currentWeapon.EffectCrit}
      displayDuration={500}
      clickImageSize={300}
      crit={hitcrit}
      onImageClick={(position) => console.log('Clicked at:', position)
      }
    >
    <div >
      <img className=' duration-5000 transition object-cover h-screen lg:w-screen overflow-hidden' src={currentBG}></img>
      <div className="absolute bg-black top-0 flex flex-row w-screen  justify-between items-center z-10">
        <div className="bg-black text-green-400 px-4 py-2 rounded font-mono text-lg font-bold h-20">
          <div className='hidden md:block text- mt-4 ml-5'>HP = {hp}</div>
        </div>
        <div className="flex gap-2">
          <button className='text-white font-bold w-35 bg-gray-500 rounded' onClick={toggleWeapon}>
            <div className="">
      
      <select
        id="Weapon"
        value={weapon}
        className="w-full p-2 border-1 rounded bg-gray-400"
        onChange={handleWeaponChange}
      >
        {weapons.map(weaponItem => (
          <option key={weaponItem.id} value={weaponItem.id}>
            {weaponItem.name}
          </option>
        ))}
      </select>
    </div>
          </button>
          <button onClick={() => setIsEditOpen(true)} className="md:hidden bg-custom-lightgradient text-black font-bold text-xl px-4 py-2 rounded hover:bg-white">
            Edit
          </button>
          <button onClick={() => setIsEditOpen(true)} className="hidden md:block bg-custom-lightgradient text-black font-bold text-xl px-4 py-2 rounded hover:bg-white">
            Edit this guy
          </button>
          <button onClick={() => setDamageOpen((v) => !v)} className="bg-yellow-500 text-black font-bold text-xl px-4 py-2 rounded hover:bg-yellow-400 transition-colors">
            Damage
          </button>
          <button onClick={async () => { await flushStats(0); navigate('/userDetail'); }} className="bg-gray-600 text-white text-xl px-4 py-2 rounded mr-3 hover:bg-gray-700">
            Back
          </button>
        </div>
      </div>

      {damageOpen && (
        <div className="absolute top-20 right-3 z-20 bg-black/80 text-white rounded-lg p-4 shadow-2xl w-64">
          <h3 className="font-bold mb-3 text-lg">{currentWeapon?.name} damage</h3>
          <label className="block text-sm mb-1">Normal hit</label>
          <input
            type="number"
            min={0}
            value={(weaponDamage[weapon] || DEFAULT_DAMAGE[weapon]).normal}
            onChange={(e) => updateDamage('normal', e.target.value)}
            className="w-full p-2 mb-3 rounded bg-ourwhite text-black"
          />
          <label className="block text-sm mb-1">Critical hit</label>
          <input
            type="number"
            min={0}
            value={(weaponDamage[weapon] || DEFAULT_DAMAGE[weapon]).crit}
            onChange={(e) => updateDamage('crit', e.target.value)}
            className="w-full p-2 rounded bg-ourwhite text-black"
          />
          <p className="text-xs text-gray-300 mt-3">Saved to this browser. Applies on next hit.</p>
        </div>
      )}
      {!isEditOpen && !showFuneral && (
        <CustomCursorImage
         cursorImage = {currentWeapon.WeaponImage}
         cursorSize = {100}/>
      )}

      <div>
      <div className="absolute top-50 left-1/2 transform -translate-x-1/2 text-white text-3xl font-bold text-center drop-shadow-lg shadow-black
      w-80 md:w-120">
        <div className=' break-words mb-2'>{Victim?.name ?? ''}</div>
        <div className='bg-black border-2 border-black rounded-2xl shadow-2xl'>
          <div className={`h-10 rounded-2xl transition-all duration-300 ease-out ${getHealthColor()}`}
          style={{ width: `${healthPercentage}%` }}><div>{/*HP*/}</div>
          </div>
        </div>
      </div>
      <div 
        className="absolute top-6/10 left-1/2 transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-100
      "
        onClick={handleCircleClick}
      >
    
        <div className={`mt-5 bg-white rounded-full border-4 border-black relative ${
          isClicked ? 'w-90 h-50 shadow-2xl shadow-red-500' : 'w-70 h-70 shadow-xl'
        }`}>
          <img className={`rounded-full  ${isClicked ? ' w-90 h-50 object-fill' : 'w-70 h-70 object-cover'}`} src={currentFace}></img>
          <div className="absolute inset-0 rounded-full items-center justify-center">
            <img className={`${isClicked ? 'rounded-full shadow-2xl w-90 h-50' : 'w-70 h-70'}`} src={face}></img>
          </div>
        </div>
      </div>
      </div>

      {showPopup && (
      <div>  
        {popupMessage.map((box)=>(
          <div 
          key={box.id}
          className="absolute border-1 bg-white text-black px-4 py-2 rounded-lg font-bold text-lg shadow-lg z-20 pointer-events-none"
          style={{
            left: `${box.x}px`,
            top: `${box.y}px`,
          }}
        >
          {box.msg}
        </div>
        ))}
      </div> 
      )}
    </div>
    </CustomCursorClick>

    {isEditOpen && (
      <SettingPopup
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSave={handleEditSave}
        victim={Victim}
      />
    )}

    {showFuneral && (
      <FuneralPopup
        isOpen={showFuneral}
        onRevive={() => { setShowFuneral(false); setHp(maxhp); }}
        onAccept={() => navigate('/userDetail')}
        characterData={{ name: Victim?.name ?? 'Player', image: victimImage }}
      />
    )}
    </div>
  );
};

export default BoxingRing