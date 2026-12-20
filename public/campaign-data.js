// Public field charts. Coordinates and route sheets are shared across crews.
// No starting seats, objectives in progress, casualties or observer data here.
export const MISSION_ACTIONS = [
 'register','relay','clear','call','cancel','survey','escort',
 'glider','cover','sweep','guardPad','reserve','crane','tug','detour','reverse',
 'mirror','raise','lower','log','transmit','link','sail','heat','tow'
]
const point=([x,y])=>({x,y})
function place(name,title,map,crew,summary,objective,marks,line,extra={}){
 const landmarks=marks.map(([name,x,y,r=4])=>({name,x,y,r}))
 return {name,title,map,crew,summary,objective,landmarks,route:line.map(point),...extra}
}
export const THEATRES = [
 place('Iraq','Gilgamesh',0,'Huda · yard pilot',
  'Call back a patrol and you might bring a rival home too. Huda has a workshop to move while the banks are busy.',
  'Escort workshops north. At 12:00 most delivered wins. Ties go to time holding the north exit alone.',
  [['West landing',35,40,3.4],['East landing',45,40,3.4],['Workshop fork',31,35],['North exit',31,15],['Third bridge',40,40,2.25]],
  [[31,35],[31,24.5],[31,15]],{basin:{x:40,y:40,r:16},crossings:[25,40,56],bays:[36.5,43.5]}),
 place('Egypt','Osiris',3,'Mariam · lock keeper',
  'The lift and glider share a feeder. Survey the old channel and the barge loses power for twenty seconds.',
  'Escort the barge north along either towpath. Most deliveries at 15:00 wins.',
  [['Lift house',35,29],['North quay',35,19.5],['Far towpath',26,24],['Survey strip',44,38]],
  [[31,30],[30,25],[30,19]]),
 place('Bhutan','Vajra',1,'Pema · rescue pilot',
  'An empty pad could save a returning pilot. Follow the column or turn back for twelve stationary signals under the ice.',
  'Guide relief flights over the upper bend. Most loads safely landed by 15:00 wins.',
  [['Departure pad',32,41],['Upper bend',39,30],['Far pad',48,26,3],['Glacier',51,44],['Return pad',24,44,2.5]],
  [[32,41],[39,30],[48,26]]),
 place('Central Asia','Citadel',2,'Zebo · dispatcher',
  'Lend a crane to the plough. Zebo can still refuse the driver. Powering the inward guns frees a tug but shuts the gallery.',
  'Protect the relief run through the gallery or around the ridge. Most deliveries by 15:00 wins.',
  [['Plough shed',30,42],['Gallery',39,42],['Turnaround',51,42,3.5],['Bypass',39,31],['Inward guns',38,49]],
  [[30,42],[39,42],[51,42]],{bypass:[[30,42],[32,31],[39,31],[49,31],[51,42]].map(point)}),
 place('Zimbabwe','Deep Engine',5,'Tariro · winding engineer',
  'One brake controls both skips. Reverse the cable before a rival takes the receiving spur.',
  'Hold the receiving spur alone as the loaded skip arrives. Most loads at 15:00 wins.',
  [['Brake house',39,36],['Pit spur',27,36],['Siding',52,36],['Old shaft',39,30]],
  [[27,36],[39,36],[52,36]]),
 place('Bolivia','Solar Foundries',0,'Luz · mirror fitter',
  'Swing the repair beam into a service lane. It heals any armour there and reveals the opposite flank.',
  'Protect the haul across the salt. Most machine loads delivered by 15:00 wins.',
  [['Mirror table',40,35],['West service',31,39],['East service',49,39],['Haul exit',55,34]],
  [[25,34],[31,39],[40,40],[49,39],[55,34]]),
 place('N. Atlantic','Drowned Continent',7,'Inês · harbour pilot',
  'Raise the stone road for armour and close the short boat lane. The pilot waits for traffic to clear.',
  'Escort ferries or lorries across the gap. Most crossings by 15:00 wins.',
  [['South winch',40,35],['North ramp',40,26],['Bell tower',40,30.5,2],['West buoy',32,30],['East buoy',48,30]],
  [[32,30],[40,30],[48,30]],{road:[[40,35],[40,30.5],[40,26]].map(point)}),
 place('Japan','Heavenly Archive',8,'Nao · radio operator',
  'Lift the log at sea. Broadcast a bearing or risk taking the strip home in silence.',
  'Transmit a log for one point or bring it to your Core for two. Highest score at 15:00 wins.',
  [['Archive float',52,55,4.5],['Radio buoy',47,53],['Lee channel',58,57]],
  [[47,53],[52,55],[58,57]]),
 place('Norway','Bifrost Array',6,'Liv · lighthouse keeper',
  'Two crews can light the fjord for everyone. Take one to sea and the channel goes dark.',
  'Escort the pilot boat. Departures rotate east, west and south. Most crossings by 15:00 wins.',
  [['South cape',57,43],['North cape',59,36],['Harbour',50,40],['Sound',64,40]],
  [[64,40],[58,40],[51.5,40]],{approaches:[
   [[30,15.5],[30.5,22.5],[32.5,27]].map(point),[[19,57.5],[25,57.5],[31.5,57.5]].map(point)
  ]}),
 place('Antarctica','Last Sanctuary',4,'Sol · station keeper',
  'Leave a heater at the shelter or tow it into the whiteout. Rivals can use the same refuge.',
  'Get the tractors to the far camp through the cold. Most deliveries at 15:00 wins.',
  [['Shelter',31,42],['Ice trench',40,43],['Far camp',52,42],['Dark return',40,48]],
  [[31,42],[40,43],[52,42]])
]
