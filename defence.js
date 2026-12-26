// Each row groups plausible alternatives. The first field is the answer.
const knowledge = `
Harappa|Indus site excavated by Daya Ram Sahni|The site lies on the Ravi in Punjab.
Mohenjo-daro|city containing the Great Bath|Its waterproof brick tank is in Sindh.
Lothal|Gujarat site associated with a dockyard|The large basin suggests maritime trade.
Dholavira|Harappan city on Khadir island|Its reservoirs helped conserve water in Kutch.
Ashoka|ruler whose Rock Edict XIII describes remorse|The conquest of Kalinga led him to promote dhamma.
Chandragupta Maurya|founder of the Mauryan empire|He displaced the Nandas at Magadha.
Samudragupta|ruler praised in Harisena’s Prayaga inscription|The inscription records a Gupta ruler’s military campaigns.
Kanishka|Kushan emperor associated with a Buddhist council in Kashmir|Look for the patron of Mahayana Buddhism based in Purushapura.
Babur|victor over Ibrahim Lodi at Panipat|The battle of 1526 established Mughal rule.
Akbar|emperor who built Fatehpur Sikri|He made it his capital in the 1570s.
Shah Jahan|builder of Delhi’s Red Fort|It was the palace fortress of Shahjahanabad.
Aurangzeb|Mughal emperor who reimposed jizya in 1679|He succeeded Shah Jahan after a war of succession.
1857|year of the sepoy uprising at Meerut|The rebellion preceded direct Crown rule in 1858.
1885|year of the first Indian National Congress session|W C Bonnerjee presided in Bombay.
1905|year of Curzon’s partition of Bengal|The partition triggered the Swadeshi movement.
1919|year of the Jallianwala Bagh massacre|It followed protests against the Rowlatt Act.
Champaran|district of Gandhi’s indigo satyagraha|The 1917 campaign challenged the tinkathia system.
Kheda|district of the 1918 Gujarat land revenue satyagraha|Crop failure prompted peasants to demand remission.
Dandi|destination of the 1930 Salt March|Gandhi broke the salt law on the Gujarat coast.
Bardoli|site of Vallabhbhai Patel’s 1928 tax protest|The campaign earned him the title Sardar.
Article 14|provision for equality before law|It guarantees equal protection of laws to every person.
Article 17|provision abolishing untouchability|This guarantee is part of the right to equality.
Article 21|protection of life and personal liberty|Deprivation requires procedure established by law.
Article 32|right to constitutional remedies in the Supreme Court|It allows petitions for enforcement of fundamental rights.
42nd|amendment introducing fundamental duties|Part IVA was inserted in 1976.
44th|amendment removing property from fundamental rights|Property is now protected under Article 300A.
73rd|amendment giving constitutional status to panchayats|Part IX deals with rural local government.
74th|amendment giving constitutional status to municipalities|Part IXA concerns urban local bodies.
Finance Commission|body under Article 280|It recommends distribution of tax proceeds.
Election Commission|body under Article 324|It supervises parliamentary and state legislature elections.
UPSC|Union body under Article 315|It conducts civil service recruitment examinations.
GST Council|body under Article 279A|It recommends indirect tax rates under GST.
Lok Sabha|house where a Money Bill must originate|The council of states can only recommend changes.
Rajya Sabha|permanent house of Parliament|About a third of members retire every two years.
President|authority summoning Parliament under Article 85|The head of state acts on ministerial advice.
Vice President|ex officio chair of the Rajya Sabha|The deputy chair takes over in this officer’s absence.
Narmada|river flowing west between Vindhyas and Satpuras|It follows a rift valley to the Gulf of Khambhat.
Godavari|longest river of peninsular India|It rises near Trimbakeshwar in Maharashtra.
Krishna|river receiving the Tungabhadra|The tributary joins it near Alampur.
Kaveri|river rising at Talakaveri|Its source is in the Brahmagiri hills of Kodagu.
Chilika|brackish lagoon in Odisha|It is separated from the Bay of Bengal by a sand barrier.
Loktak|lake famous for floating phumdis|Keibul Lamjao National Park lies on this Manipur lake.
Wular|Kashmir lake fed by the Jhelum|It lies in Bandipora district.
Vembanad|lake associated with Kuttanad|This is a major part of the Kerala backwaters.
Zoji La|pass between Kashmir Valley and Ladakh|It connects the Sonamarg and Dras areas.
Nathu La|Sikkim pass on the old Tibet trade route|It lies east of Gangtok.
Shipki La|pass near the entry of the Sutlej into India|Look in Kinnaur, Himachal Pradesh.
Palghat Gap|break between the Nilgiri and Anaimalai hills|It links Palakkad and Coimbatore.
Black|soil known for deep cracks when dry|Clay-rich regur retains moisture and supports cotton.
Laterite|soil formed by intense tropical leaching|Heavy rain washes away soluble bases.
Alluvial|soil with khadar and bhangar varieties|These are newer and older river deposits.
Red|soil named for the colour of oxidised iron|Ferric compounds give the characteristic rusty tint.
Kaziranga|Assam park famous for one-horned rhinoceroses|Look in the Brahmaputra floodplain.
Gir|natural home of wild Asiatic lions in India|The protected forest is in Saurashtra.
Hemis|Ladakh park known for snow leopards|It is a high-altitude trans-Himalayan habitat.
Sundarbans|mangrove tiger habitat in West Bengal|It lies in the Ganga–Brahmaputra delta.
Watt|SI unit of power|Power is energy transferred per second.
Joule|SI unit of work|Multiply a force in newtons by displacement in metres along the force.
Pascal|SI unit of pressure|Divide normal force by area in square metres.
Newton|SI unit of force|Multiply mass in kilograms by acceleration in metres per second squared.
Ampere|SI base unit of electric current|Current measures charge flowing per second.
Volt|unit of electric potential difference|Divide work in joules by charge in coulombs.
Ohm|unit of electrical resistance|Divide potential difference by current.
Farad|unit of capacitance|Divide charge stored by potential difference.
Refraction|effect making a stick look bent in water|Light changes speed and direction at an oblique interface.
Diffraction|effect spreading waves through a narrow slit|Spreading is strongest for openings comparable to wavelength.
Dispersion|effect splitting white light into colours in a prism|The refractive index depends on wavelength.
Reflection|effect responsible for a sound echo|A surface sends the wave back towards the listener.
Vitamin A|vitamin whose deficiency causes night blindness|Retinal is needed in rod cells for dim-light vision.
Vitamin B1|vitamin whose deficiency causes beriberi|The nutrient is also called thiamine.
Vitamin C|vitamin whose deficiency causes scurvy|Ascorbic acid supports collagen synthesis.
Vitamin D|vitamin whose deficiency causes nutritional rickets|Poor calcium absorption impairs bone mineralisation.
Insulin|hormone lowering blood glucose after meals|Pancreatic beta cells release it to promote uptake and storage.
Glucagon|pancreatic hormone raising blood glucose|Alpha cells release it to stimulate liver glycogen breakdown.
Thyroxine|iodine-containing hormone regulating metabolism|It is also called T4.
Adrenaline|hormone of the acute fight-or-flight response|The adrenal medulla releases it to raise heart rate.
Ribosome|site of translation in cells|It reads messenger RNA to assemble amino acids.
Mitochondrion|organelle containing cristae|Inner membrane folds carry respiratory chain proteins.
Chloroplast|organelle containing grana|Stacks of thylakoids capture light energy.
Lysosome|organelle containing acidic digestive enzymes|It breaks down cellular waste.
Sodium bicarbonate|chemical name of baking soda|Its formula is NaHCO₃.
Calcium oxide|chemical name of quicklime|Heating limestone drives off carbon dioxide and leaves CaO.
Calcium hydroxide|chemical name of slaked lime|Adding water to quicklime gives Ca(OH)₂.
Sodium chloride|chemical name of common salt|Its ions combine in a 1 to 1 ratio to form NaCl.
Nitrogen|most abundant gas in dry air|It makes up about 78 percent by volume.
Oxygen|gas evolved in light reactions of photosynthesis|Splitting water releases this gas.
Argon|most abundant noble gas in air|It accounts for just under one percent of dry air.
Carbon dioxide|gas turning limewater milky by forming calcium carbonate|The gas reacts with calcium hydroxide to give a white precipitate.
Geneva|headquarters of WHO|The UN health agency is based in French-speaking Switzerland.
Paris|headquarters of UNESCO|The education and culture agency is based in France.
Rome|headquarters of FAO|The food and agriculture agency is based in Italy.
Vienna|headquarters of IAEA|The atomic energy agency is based in Austria.
Kathmandu|location of the SAARC secretariat|The secretariat is in Nepal.
Jakarta|location of the ASEAN secretariat|The regional body has its secretariat on Java.
Dhaka|location of the BIMSTEC secretariat|The Bay of Bengal grouping has its secretariat in Bangladesh.
Brussels|location of NATO headquarters|The alliance is headquartered in Belgium.
Khadakwasla|location of the National Defence Academy|The tri-service academy is near Pune.
Dundigal|location of the Air Force Academy|The academy is near Hyderabad.
Ezhimala|location of the Indian Naval Academy|Look on the coast of Kerala in Kannur district.
Dehradun|location of the Indian Military Academy|The academy is in the Doon Valley.
Garuda|India–France bilateral air exercise|Distinguish the air exercise from the naval exercise Varuna.
Varuna|India–France bilateral naval exercise|It is named after a deity associated with water.
Yudh Abhyas|bilateral army exercise between India and the US|It focuses on cooperation between land forces.
Indra|joint exercise series between India and Russia|The name combines elements of the two partner countries.
Tejas|Indian light combat aircraft|The LCA programme produced a single-engine fighter.
Dhruv|Indian advanced light helicopter|HAL developed this multi-role rotorcraft.
Prachand|Indian light combat helicopter|The LCH is designed for combat including high-altitude operations.
Netra|Indian airborne early warning system on an EMB-145|The radar platform provides airborne surveillance.
Param Vir Chakra|highest wartime gallantry decoration in India|It ranks above the Maha Vir Chakra.
Ashoka Chakra|highest peacetime gallantry decoration in India|It ranks above the Kirti Chakra.
Maha Vir Chakra|second-highest wartime gallantry decoration|It comes between Param Vir Chakra and Vir Chakra.
Kirti Chakra|second-highest peacetime gallantry decoration|It comes between Ashoka Chakra and Shaurya Chakra.
Thomas Cup|world men’s team trophy in badminton|Its women’s counterpart is the Uber Cup.
Uber Cup|world women’s team trophy in badminton|Its men’s counterpart is the Thomas Cup.
Davis Cup|international men’s team competition in tennis|National teams play singles and doubles rubbers.
Santosh Trophy|Indian senior men’s inter-state football championship|State associations compete for this national football trophy.
Kathakali|Kerala dance drama with elaborate face paint|Colour-coded makeup helps identify character types.
Kuchipudi|classical dance named after a village in Andhra Pradesh|The village lies in Krishna district.
Sattriya|dance associated with Assamese Vaishnava monasteries|The monasteries are called sattras.
Odissi|dance associated with the Jagannath temple tradition|The tribhanga posture is characteristic of this Odisha form.
Repo rate|rate at which RBI lends against securities under repo|A repurchase agreement supplies short-term liquidity.
Cash reserve ratio|share of bank deposits kept as cash balance with RBI|This mandatory balance is held with the central bank.
Statutory liquidity ratio|requirement to maintain liquid assets such as approved securities|Banks hold these assets themselves.
Fiscal deficit|excess of total government expenditure over non-borrowed receipts|It measures the government’s borrowing requirement.
`;

const vocabulary = `
abate|subside|become less intense
bolster|strengthen|give additional support
evade|avoid|escape by clever means
scrutinise|inspect|examine in detail
frugal|thrifty|careful with money
candid|frank|open in expressing opinions
vigilant|watchful|alert to danger
transient|temporary|lasting only a short time
rescind|revoke|formally cancel a decision
disclose|reveal|make information known
deter|discourage|make an action less attractive
mend|repair|restore something broken
lucid|clear|easy to understand
arduous|difficult|requiring great effort
meticulous|thorough|paying attention to every detail
obsolete|outdated|no longer in use
baffle|confuse|leave someone puzzled
commend|praise|express approval of
imitate|mimic|copy another person’s behaviour
hasten|accelerate|make something happen sooner
reluctant|unwilling|hesitant to act
impartial|unbiased|favouring neither side
resilient|quick to recover|able to bounce back after difficulty
docile|obedient|easy to control or teach
scarcity|shortage|a lack of supply
peril|danger|a serious risk of harm
zeal|enthusiasm|great energy for a cause
remorse|regret|distress about a wrong committed
tenacious|persistent|unwilling to give up
prudent|wise|showing good judgment
hostile|unfriendly|showing opposition
dormant|inactive|temporarily at rest
refute|disprove|show a claim to be false
anticipate|expect|see something coming
concede|admit|accept a point after resistance
endure|withstand|bear a difficulty
tranquil|calm|free from disturbance
sterile|infertile|unable to reproduce
robust|sturdy|strongly built
meagre|scanty|too little in amount
`;
const opposites = `
expand|contract|increase in size
conceal|expose|hide from view
pardon|punish|forgive an offence
unite|divide|bring together
abundant|scarce|available in plenty
rigid|flexible|unable to bend
humble|arrogant|modest about oneself
vague|precise|unclear in meaning
optimism|pessimism|expectation of a good outcome
harmony|discord|agreement between people
liberty|captivity|freedom from restraint
victory|defeat|success in a contest
artificial|natural|made by people
remote|nearby|far away
permanent|temporary|intended to last indefinitely
voluntary|compulsory|done by choice
accelerate|decelerate|increase speed
accept|reject|agree to take
ascend|descend|move upwards
acquire|lose|gain possession
`;
const phrases = `
break the ice|start a friendly conversation|removing a social barrier
spill the beans|reveal a secret|letting hidden information out
miss the boat|lose an opportunity|arriving too late to board
hit the sack|go to sleep|a sack used as bedding
once in a blue moon|very rarely|an unusual lunar occurrence
in the nick of time|just before it is too late|a very narrow margin of time
at the drop of a hat|without hesitation|responding immediately to a signal
around the clock|continuously|covering every hour on the dial
burn the midnight oil|work late into the night|keeping a lamp burning to study
cut corners|skip necessary steps|taking a shortcut at the cost of quality
throw in the towel|give up|a boxing second signalling surrender
pull someone’s leg|tease someone|a playful trick
a blessing in disguise|an apparent setback that helps|a benefit hidden by first appearances
a red herring|a distracting clue|a false trail diverting attention
a piece of cake|an easy task|something pleasant requiring little effort
a bone of contention|a cause of disagreement|something two parties fight over
a person who studies birds|ornithologist|ornithology is the study of birds
a person who studies insects|entomologist|entomology concerns insects
a person who studies rocks and Earth history|geologist|geology examines the solid Earth
a person who studies ancient material remains|archaeologist|archaeology examines artefacts and ruins
a person who collects stamps|philatelist|philately concerns postage stamps
a person who compiles dictionaries|lexicographer|lexicography is dictionary writing
a person who knows many languages|polyglot|poly means many and glot relates to language
a person who draws maps|cartographer|cartography is map making
a life story written by its subject|autobiography|auto indicates the self
a speech of praise|eulogy|a eulogy honours someone in words
a list of books consulted|bibliography|biblio relates to books
a handwritten document|manuscript|manu refers to the hand
`;
const grammar = `
Each of the pilots ___ a locker.|has|have|are|were|Each is singular even before a plural noun.
The news ___ encouraging yesterday.|was|were|is|have been|News is singular and yesterday fixes past time.
Neither of the two answers ___ correct in this key.|is|has|have|be|Use a singular finite verb for neither in formal English.
The quality of the boots ___ improved since May.|has|have|is|was|Quality is singular and since May calls for the present perfect.
The captain, along with her crew, ___ arrived.|has|have|are|were|The intervening phrase does not change the singular subject.
Ten kilometres ___ a long distance for a beginner.|is|have|were being|be|A distance treated as one quantity takes a singular verb.
One of my friends ___ in Mysuru.|lives|live|living|have lived|One is the head of the subject.
The scissors ___ on the desk yesterday.|were|was|is|has been|Scissors takes plural agreement.
By the time we arrived, the train ___ already left.|had|has|will have|having|The earlier completed past event takes the past perfect.
If I had seen the signal, I ___ stopped.|would have|will have|would|had|A third conditional uses would have plus the past participle.
She has trained here ___ 2022.|since|for|during|by|A starting point calls for since.
We have waited ___ three hours.|for|since|from|at|Use for with a duration.
He is senior ___ me.|to|than|from|over|Senior takes the preposition to.
She prefers tea ___ coffee.|to|than|against|over to|The conventional pair is prefer X to Y.
The team succeeded ___ reaching the summit.|in|on|at to|by to|Succeed in takes a gerund.
The witness was accused ___ lying.|of|for|by|with|Accuse someone of an act.
He insisted ___ seeing the report.|on|to|at|for|Insist on is followed by a noun or gerund.
She is capable ___ leading the unit.|of|to|for|with|Capable of takes a gerund.
The result depends ___ the weather.|on|of|to|by|Depend takes on before the determining factor.
Please refrain ___ talking.|from|of|to|at|Refrain from means avoid doing something.
No sooner had we left ___ it began to rain.|than|when|then|that|No sooner pairs with than.
Hardly had she sat down ___ the bell rang.|when|than|then|that|Hardly pairs with when here.
Either the map ___ the compass is missing.|or|nor|and|but|Either introduces alternatives linked by or.
Both Ravi ___ Meera qualified.|and|or|nor|as|Both calls for and.
She avoided ___ the same error.|making|make|to make|made|Avoid takes a gerund.
Let him ___ first.|speak|speaks|to speak|speaking|Let takes an object and the bare infinitive.
I look forward to ___ you.|meeting|meet|met|have met|To is a preposition here and takes a gerund.
The officer made us ___ the drill.|repeat|to repeat|repeated|repeating|Active causative make takes a bare infinitive.
The cadet ran ___ than I did.|faster|fastest|fast|more faster|Than requires a comparative without double marking.
This is the ___ of the three routes by distance.|shortest|shorter|short|most shortest|Compare three routes with a superlative.
He hurt ___ while playing alone.|himself|herself|itself|ourselves|The reflexive pronoun for he is himself.
Between you and ___, the plan needs work.|me|I|my|mine|Between is a preposition and requires the object form.
`;

function grouped(data, ask, explain) {
  const rows=data.trim().split('\n').map(r=>r.split('|'));
  return rows.map((r,i)=>{
    const group=rows.slice(i-i%4,i-i%4+4);
    return [ask(...r), r[1], group.filter(x=>x!==r).map(x=>x[1]),explain(...r)];
  });
}
const gk=grouped(knowledge.trim().split('\n').map(line=>{
  const [a,b,c]=line.split('|');return [b,a,c].join('|');
}).join('\n'), x=>'Identify the '+x+'.', (x,a,h)=>[h,'This identifies '+a+' as the '+x+'.']);
const english=[
  ...grouped(vocabulary,w=>'Choose the closest meaning of “'+w+'”.',(w,a,h)=>['“'+w+'” means '+h+'.','The closest match is “'+a+'”.']),
  ...grouped(opposites,w=>'Choose the opposite of “'+w+'”.',(w,a,h)=>['“'+w+'” means '+h+'.','Reverse this meaning to get “'+a+'”.']),
  ...grouped(phrases,x=>'Choose the best equivalent for “'+x+'”.',(w,a,h)=>['Use this clue — '+h+'.','The matching expression is “'+a+'”.']),
  ...grammar.trim().split('\n').map(row=>{
    const [q,a,b,c,d,h]=row.split('|');
    return ['Fill the blank. '+q,a,[b,c,d],[h,q.replace('___',a)]];
  })
];

function numeric(q,a,rule,calculation,step=1){
  return [q,String(a),[a+step,a+2*step,a>step?a-step:a+3*step].map(String),[rule,calculation+' = '+a+'.']];
}
function maths(n){
  const b=n+3, t=5*n, k=n+1;
  return [
    numeric('Find 15% of '+(20*n)+'.',3*n,'Percent means per hundred.',20*n+' × 15 ÷ 100'),
    numeric('An item costs ₹'+100*n+' and sells for ₹'+120*n+'. Find the profit in rupees.',20*n,'Subtract cost from selling price.',120*n+' − '+100*n,10),
    numeric('Find the simple interest in rupees on ₹'+500*n+' at 6% per year for two years.',60*n,'Use principal × rate × time ÷ 100.',500*n+' × 6 × 2 ÷ 100',30),
    numeric('Two numbers are in the ratio 3 to 5. Their sum is '+8*n+'. Find the larger.',5*n,'Divide the sum into eight equal parts.',8*n+' ÷ 8 × 5',n),
    numeric('A vehicle covers '+(50+n)*n+' km in '+n+' hours and another '+(30+n)*n+' km in '+n+' hours. Find its average speed in km/h.',40+n,'Divide total distance by total time.',(80+2*n)*n+' ÷ '+2*n,5),
    numeric('A train of length '+20*n+' m crosses a pole at 36 km/h. How many seconds does it take?',2*n,'Convert 36 km/h to 10 m/s. The train travels its length.',20*n+' ÷ 10'),
    numeric('A finishes a job in '+3*n+' days and B in '+6*n+' days. How many days together?',2*n,'Add daily work rates and take the reciprocal.','1 ÷ (1/'+3*n+' + 1/'+6*n+')'),
    numeric('Find the mean of '+[n,n+2,n+4,n+6,n+8].join(', ')+'.',n+4,'The mean of evenly spaced numbers is the midpoint.','('+n+' + '+(n+8)+') ÷ 2'),
    numeric('After a 20% reduction the price is ₹'+80*n+'. Find the original price in rupees.',100*n,'The new price is 80% of the original.',80*n+' × 100 ÷ 80',20),
    numeric('A bag has '+n+' red and '+2*n+' blue balls. How many green balls must be added to make green half the total?',3*n,'Green must equal all non-green balls combined.',n+' + '+2*n),
    numeric('Find the HCF of '+6*n+' and '+9*n+'.',3*n,'Their difference divides both, so it is the greatest common factor.',9*n+' − '+6*n,n),
    numeric('Find the LCM of '+3*n+' and '+4*n+'.',12*n,'Factor out '+n+'. The remaining 3 and 4 are coprime.',n+' × 3 × 4',n),
    numeric('Solve for x if 3x + '+b+' = '+(3*t+b)+'.',t,'Subtract the constant and divide by 3.','('+(3*t+b)+' − '+b+') ÷ 3'),
    numeric('If x + y = '+b+' and xy = '+n+', find x² + y².',b*b-2*n,'Expand (x + y)² and subtract 2xy.',b+'² − 2 × '+n,n),
    numeric('Find the larger root of x² − '+(n+b)+'x + '+n*b+' = 0.',b,'Factor as (x − '+n+')(x − '+b+') = 0.','Larger root = max('+n+', '+b+')'),
    numeric('A rectangle has perimeter '+6*n+' cm and width '+n+' cm. Find its area in cm².',2*n*n,'Length is half the perimeter minus the width.','('+3*n+' − '+n+') × '+n,n),
    numeric('Find the hypotenuse in cm of a right triangle with legs '+3*n+' and '+4*n+' cm.',5*n,'Apply the Pythagorean theorem.','√('+3*n+'² + '+4*n+'²)',n),
    numeric('Find the circumference in cm for radius '+7*n+' cm. Use π = 22/7.',44*n,'Circumference equals 2πr.','2 × 22/7 × '+7*n,22),
    numeric('A cube has side '+k+' cm. Find its total surface area in cm².',6*k*k,'There are six square faces.','6 × '+k+'²',k*k),
    numeric('A vertical pole casts a shadow '+t+' m long at a solar elevation of 45°. Find its height in metres.',t,'Height divided by shadow length equals tan 45°, which is 1.',t+' × 1')
  ];
}
function reasoning(n){
  const dirs=['North','North-east','East','South-east','South','South-west','West','North-west'];
  const turn=1+n%7, end=(n+turn)%8;
  const seq=f=>[1,2,3,4].map(f).join(', ')+', ?';
  const letter=i=>String.fromCharCode(65+i%26);
  const shift=(w,d)=>[...w].map(c=>letter(c.charCodeAt(0)-65+d)).join('');
  const word=['WING','CAMP','SHIP','BASE','RANK','TEAM','FLAG','UNIT','ZONE','CREW'][n];
  return [
    numeric('Complete the series. '+seq(i=>n+i*i),n+25,'The differences are 3, 5 and 7. Add 9 next.',(n+16)+' + 9'),
    numeric('Complete the series. '+seq(i=>n*2**i),32*n,'Each term doubles.',16*n+' × 2',n),
    numeric('Complete the series. '+seq(i=>i*n+1),5*n+1,'Each step adds '+n+'.',(4*n+1)+' + '+n),
    numeric('A cadet ranks '+(n+3)+' from the front and '+(2*n+1)+' from the back. How many cadets are in line?',3*n+3,'Both ranks count the same cadet. Subtract one.',(n+3)+' + '+(2*n+1)+' − 1'),
    ['Face '+dirs[n]+'. Turn '+45*turn+'° clockwise. Which direction do you face?',dirs[end],[1,2,6].map(d=>dirs[(end+d)%8]),['Divide the turn by 45° to get '+turn+' compass steps.','Count clockwise from '+dirs[n]+' to reach '+dirs[end]+'.']],
    ['If AIR becomes '+shift('AIR',n)+', use the same fixed letter shift on '+word+'.',shift(word,n),[1,2,3].map(d=>shift(word,n+d)),['A moves to '+letter(n)+', a forward shift of '+n+'.','Wrap after Z. '+[...word].map(c=>c+' → '+shift(c,n)).join(', ')+'.']],
    ['Identify the next letter. '+[0,1,2,3].map(i=>letter(i*n)).join(', ')+', ?',letter(4*n),[1,2,3].map(d=>letter(4*n+d)),['Advance by '+n+' letters, wrapping after Z.','Starting from '+letter(3*n)+' gives '+letter(4*n)+'.']]
  ];
}
export function createPaper(subject,count,shuffle){
  const variants=shuffle([2,3,4,5,6,7]);
  const rows=subject===0?english:subject===1?gk:
    variants.flatMap(n=>subject===2?maths(n):reasoning(n));
  return shuffle(rows).slice(0,count).map(([prompt,answer,others,steps])=>{
    const choices=shuffle([answer,...others]);
    return {prompt,choices,steps,key:'ABCD'[choices.indexOf(answer)]};
  });
}
