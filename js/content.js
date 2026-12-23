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
        { from: 'yasmine', text: 'My sensors under the streets tell me when a drain is blocked or water is rising.' },
        { from: 'yasmine', text: 'I cross that with the weather. I see this flood six hours before it starts.' },
        { from: 'yasmine', text: 'Before the first drop, I empty the underground tanks to make room, then I warn everyone.' },
        { from: 'news', text: 'Not science fiction: China chose its first 16 sponge city pilots in 2015.', src: 3 }
      ] },
    { id: 'how', nav: 'Inside', year: 50, rain: true, view: 'cut', title: 'Under the street', text: 'Follow a drop of rain from the roof to the tank. Choose a number to see each part.', points: 'cut', notes: [
        { from: 'yasmine', text: 'Follow the blue drops. They sink through the paving, the sand and the gravel, then I store them.' },
        { from: 'city', text: 'In dry summers, this water goes back to parks and farms.' }
      ] },
    { id: 'prototype', nav: 'Street', year: 50, rain: false, view: 'proto', title: 'One street, five ideas', text: 'Pick a number to get closer. Drag to look around.', points: 'hot',
      notes: [
        { from: 'yasmine', text: '9:00. Storm at 3 p.m. Take Metro line 4.' },
        { from: 'amira', view: 'amira', text: 'I got the alert this morning. Six hours early! I will be home before the rain.' },
        { from: 'hedi', view: 'hedi', text: 'Yasmine changed my route before the storm. I have not missed a stop.' }
      ] },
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
    ['Smart sensors', 'They detect blocked drains and rising water, live.', 'sensors', 'h_sensors'],
    ['Permeable roads', 'Water soaks into the ground instead of flooding the street.', 'roads', 'h_roads'],
    ['Green roofs', 'They absorb rain and keep buildings cool.', 'roofs', 'h_roofs'],
    ['Underground tanks', 'They store water for parks and farms during droughts.', 'tanks', 'h_tanks'],
    ['Citizen app', 'It sends alerts and safe routes. SMS, radio and sirens reach everyone else.', 'app', 'h_app']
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
    ['AFP via Space Daily, January 2026', 'Tunisia flood death toll rises to five with four missing', 'https://www.spacedaily.com/reports/Tunisia_flood_death_toll_rises_to_five_with_four_missing_999.html'],
    ['Water (MDPI), 2017', 'Research on China’s sponge city pilots', 'https://www.mdpi.com/2073-4441/9/9/594'],
    ['Al Jazeera, 20 January 2026', 'Four killed by floods after Tunisia’s worst rainfall in 70 years', 'https://www.aljazeera.com/news/2026/1/20/four-killed-by-floods-after-tunisias-worst-rainfall-in-70-years']
  ]
};
