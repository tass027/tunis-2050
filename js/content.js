/* All the text of the experience. Edit here; no other file needs to change.
   A note is one notification: from = amira | fatma | hedi | sami | yasmine | news | city
   view = optional camera move when the note arrives (see VIEWS in world.js). */
window.CONTENT = {
  from: {
    amira: ['Amira', 'Student'], fatma: ['Khalti Fatma', 'Grandmother'], hedi: ['Hedi', 'Bus driver'], sami: ['Sami', 'Medina shopkeeper'],
    yasmine: ['Yasmine', 'City AI'], news: ['News', '2026'], city: ['City of Tunis', '2050']
  },
  chapters: [
    { id: 'meet', nav: 'Meet', year: 26, rain: false, view: 'city', title: 'Four people, one storm', text: 'It is 17 September 2026 in Tunis. Clouds are building. Meet the people who will live this day twice.',
      notes: [
        { from: 'amira', view: 'amira', text: 'I have class this afternoon. The bus should be here any minute.' },
        { from: 'fatma', view: 'fatma', text: 'I have lived on this street all my life. I have no smartphone, and I never needed one.' },
        { from: 'hedi', view: 'hedi', text: 'When it floods, my line is cut and people wait for a bus that cannot come.' },
        { from: 'sami', view: 'sami', text: 'My shop is on the ground floor. When I see clouds, I watch the drain.' }
      ] },
    { id: 'flood', nav: '2026', year: 26, rain: true, view: 'flood', title: 'The day it rained', text: 'How long does it take for a street in Tunis to turn into a river? A few hours.',
      notes: [
        { from: 'news', text: 'Greater Tunis: classes suspended from 3 p.m. as torrential rain floods streets.', src: 0 },
        { from: 'news', view: 'drain', text: 'The rain overwhelms the drains. Where waste blocks them, water has nowhere to go.', src: 1 },
        { from: 'fatma', view: 'fatma', text: 'The water is coming in. Nobody warned me.' },
        { from: 'amira', view: 'amira', text: 'Still waiting. The bus never came.' },
        { from: 'news', view: 'flood', text: 'It was not the first time. In January, floods killed at least five people, with some regions seeing their heaviest rain since 1950.', src: 2 }
      ] },
    { id: 'yasmine', nav: '2050', year: 50, rain: true, view: 'yasmine', title: 'A city that drinks the rain', text: 'In 2050, Tunis is a Sponge City. Its brain is an AI named Yasmine, after the flower of Tunis.',
      notes: [
        { from: 'yasmine', view: 'hello', wave: true, text: 'Aslema! I am Yasmine, the AI that watches over Tunis. I am named after our jasmine flower.' },
        { from: 'yasmine', view: 'yasmine', text: 'My sensors under the streets tell me when a drain is blocked or water is rising.' },
        { from: 'yasmine', text: 'I cross that with the weather. I see this flood six hours before it starts.' },
        { from: 'yasmine', text: 'Before the first drop, I empty the underground tanks to make room, then I warn everyone.' },
        { from: 'news', text: 'Not science fiction: China chose its first 16 sponge city pilots in 2015.', src: 3 }
      ] },
    { id: 'how', nav: 'Inside', year: 50, rain: true, view: 'cut', title: 'Under the street', text: 'Follow a drop of rain from the roof to the tank. Choose a number to see each part.', points: 'cut', notes: [
        { from: 'yasmine', text: 'Follow the blue drops. They sink through the paving, the sand and the gravel, then I store them.' },
        { from: 'city', text: 'In dry summers, this water goes back to parks and farms.' }
      ] },
    { id: 'prototype', nav: 'Street', year: 50, rain: false, view: 'proto', title: 'One street, five ideas', text: 'Pick a number to see how each part works. Drag to look around.', points: 'hot',
      notes: [
        { from: 'yasmine', text: '9:00. Storm at 3 p.m. Take Metro line 4.' },
        { from: 'amira', view: 'amira', text: 'I got the alert this morning. Six hours early! I will be home before the rain.' },
        { from: 'hedi', view: 'hedi', text: 'Yasmine changed my route before the storm. I have not missed a stop.' }
      ] },
    { id: 'workflow', nav: 'Workflow', year: 50, rain: false, view: 'w_predict', title: 'One storm, step by step', text: 'Follow the prototype through one day. Times and figures are an example.', steps: true, notes: [] },
    { id: 'limits', nav: 'Limits', year: 50, rain: true, view: 'limits', title: 'What could go wrong', text: 'Without maintenance, a smart sensor is just another blocked drain. Switch it off and watch.', maint: true,
      notes: [
        { from: 'sami', text: 'It is expensive. Will rich neighbourhoods get it first?' },
        { from: 'fatma', view: 'fatma', text: 'And me, without a smartphone? Sirens, radio, SMS and my neighbours warn me now.' },
        { from: 'city', view: 'limits', text: 'Our rule: highest flood risk first, not richest areas. Humans keep control, with a manual mode.' }
      ] },
    { id: 'compare', nav: 'Compare', year: 50, rain: true, view: 'compare', title: 'The same storm, twice', text: 'Drag the line to move between 2026 and 2050.', compare: true, notes: [] },
    { id: 'mayor', nav: 'Decide', year: 50, rain: false, view: 'mayor', title: 'You are the mayor', text: 'Your budget is limited. What do you build first?', vote: true,
      notes: [{ from: 'sami', text: 'You cannot protect everything at once. Which neighbourhood would you start with?' }] }
  ],
  hot: [
    ['Smart sensors', 'They detect blocked drains and rising water, live.', 'sensors', 'h_sensors', [['Measures', 'Water level, flow in the drain, battery'], ['Sends', 'A reading every minute, more often in the rain'], ['Weak point', 'Mud and waste, so it reports its own faults']]],
    ['Permeable roads', 'Water soaks into the ground instead of flooding the street.', 'roads', 'h_roads', [['Made of', 'Porous paving on sand and gravel'], ['Does', 'Filters the rain and leads it to the tank'], ['Weak point', 'Dust closes the pores, so it needs cleaning']]],
    ['Green roofs', 'They absorb rain and keep buildings cool.', 'roofs', 'h_roofs', [['Made of', 'A drainage layer, light soil and plants'], ['Does', 'Holds the first rain and releases it slowly'], ['Weak point', 'Once soaked, it cannot hold a violent storm']]],
    ['Underground tanks', 'They store water for parks and farms during droughts.', 'tanks', 'h_tanks', [['Before', 'Emptied to make room'], ['During', 'Fill with the water from the street'], ['Weak point', 'Two storms in a row leave little room']]],
    ['Citizen app', 'It sends alerts and safe routes.', 'app', 'h_app', [['Shows', 'The time of the storm and a safe way home'], ['No phone', 'Siren, radio, text message and neighbours'], ['Weak point', 'Power cuts, so sirens have their own battery']]]
  ],
  /* what Yasmine says when the maintenance is switched off, then on */
  worried: 'I cannot see my drains any more. Without your teams, I am blind.', relieved: 'Thank you! My sensors are back. We are a team.',
  /* the prototype's workflow: views are shown one after the other, rows are [label, text] */
  steps: [
    { time: '8:55', name: 'Detect', text: 'Every sensor sends its reading. Sensor 4 turns red: leaves and waste block the drain.', views: ['w_detect'], rows: [['Receives', 'Water level, flow and battery of each sensor'], ['Sends', 'A live map of the drains to Yasmine'], ['If it fails', 'A silent sensor is treated as a fault and checked']], note: { from: 'yasmine', text: 'Sensor 4 is red. The water cannot leave this corner.' } },
    { time: '9:00', name: 'Predict', text: 'Yasmine crosses the sensors with the weather and the height of each street. The flood is expected at 3 p.m.', views: ['w_predict'], rows: [['Receives', 'Sensor map, weather forecast, street heights'], ['Sends', 'A risk level for each district: green, amber or red'], ['If it fails', 'The forecast can be wrong, so it is updated all day']], note: { from: 'yasmine', text: 'Two districts are red. We have six hours.' } },
    { time: '9:05', name: 'Decide', text: 'Yasmine proposes a plan. A person reads it, changes it if needed, and approves it.', views: ['w_decide'], rows: [['Receives', 'The risk map and a proposed plan'], ['Sends', 'An approved order to the teams'], ['If it fails', 'Manual mode: people run everything without the AI']], note: { from: 'yasmine', text: 'I recommend. A human decides.' } },
    { time: '9:10', name: 'Warn', text: 'Everyone gets the same alert at the same time, with or without a smartphone.', views: ['amira', 'fatma'], rows: [['Receives', 'The approved alert'], ['Sends', 'App and text message, siren, radio, neighbours'], ['If it fails', 'If the network is down, sirens and radio still work']], note: { from: 'amira', text: 'Storm at 3 p.m. I will take Metro line 4 and be home before the rain.' } },
    { time: '9:30', name: 'Prepare', text: 'A team clears drain 4 while the tanks are emptied to make room for the storm.', views: ['w_clean', 'h_tanks'], rows: [['Receives', 'The list of blocked drains and full tanks'], ['Sends', 'Stored water to parks, a clean drain to the map'], ['If it fails', 'A pump that stops is reported and replaced by hand']], note: { from: 'city', text: 'Drain 4 is clean. The sensor is blue again.' } },
    { time: '14:00', name: 'Reroute', text: 'Buses leave the low street before it is wet. The red line closes and the blue line opens.', views: ['w_route', 'hedi'], rows: [['Receives', 'The streets at risk and the bus lines'], ['Sends', 'A new route to drivers and to the app'], ['If it fails', 'Drivers keep a printed safe route']], note: { from: 'hedi', text: 'I have my new route. I will not miss a stop.' } },
    { time: '15:00', name: 'Absorb', text: 'The storm arrives. Roofs hold the first rain, the paving lets the rest through, and the tank fills.', views: ['w_absorb'], rain: true, rows: [['Receives', 'The rain'], ['Sends', 'Filtered water to the tank'], ['If it fails', 'Beyond its limit, the old drains take the overflow']], note: { from: 'yasmine', text: 'The tank is filling and the street stays clear.' } },
    { time: 'Next day', name: 'Reuse', text: 'The stored water goes back to trees, parks and farms. The teams check every sensor before the next storm.', views: ['w_reuse'], rows: [['Receives', 'The stored water and the list of faults'], ['Sends', 'Water to parks, repairs to the teams'], ['If it fails', 'Without this check, the next storm floods the street']], note: { from: 'fatma', text: 'My street is dry, and the garden is green.' } }
  ],
  cut: [
    ['Green roof', 'Plants and soil drink the first rain, so less water reaches the street.'],
    ['Permeable paving', 'Water passes between the stones, then through sand and gravel that filter it.'],
    ['Underground tank', 'Yasmine empties it before the storm, so there is room when the rain arrives.'],
    ['Reuse', 'Stored water is pumped back to trees, parks and farms.'],
    ['Sensor', 'Water level and drain status, sent to Yasmine in real time.'],
    ['Yasmine', 'She predicts and recommends. People can always take over.']
  ],
  votes: [
    ['Sensors', 'You see the flood coming. But the water still needs somewhere to go, and sensors need care every year.'],
    ['Green roofs', 'Cooler buildings and less runoff. But a violent storm fills them quickly.'],
    ['New drains', 'Water leaves faster. But without regular cleaning, they block again.']
  ],
  ending: 'By 2050, Tunis will have stopped fearing the rain. Will everyone be protected?',
  sources: [
    ['Euronews, 18 September 2026', 'Torrential rain and flooding slam Tunis, forcing schools to close', 'https://www.euronews.com/video/2026/09/18/torrential-rain-and-flooding-slam-tunis-forcing-schools-to-close'],
    ['ReliefWeb / ECHO, 21 January 2026', 'Tunisia floods: daily flash', 'https://reliefweb.int/report/tunisia/tunisia-floods-catnat-media-gdacs-institut-national-de-la-meteorologie-tunisia-echo-daily-flash-21-january-2026'],
    ['AFP via Terra Daily, January 2026', 'Tunisia flood death toll rises to five with four missing', 'https://terradaily.com/tunisia-flood-death-toll-rises-to-five-with-four-missing-999/'],
    ['Water (MDPI), 2017', 'Research on China’s sponge city pilots', 'https://www.mdpi.com/2073-4441/9/9/594'],
    ['Al Jazeera, 20 January 2026', 'Four killed by floods after Tunisia’s worst rainfall in 70 years', 'https://www.aljazeera.com/news/2026/1/20/four-killed-by-floods-after-tunisias-worst-rainfall-in-70-years']
  ]
};
