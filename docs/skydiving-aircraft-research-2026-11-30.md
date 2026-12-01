# Skydiving jump aircraft: a reference for the per-drop-zone config

Research note, read-only web work, written by a research agent of the maintainer's coding agent (Anthropic's Claude Code) under a contract shown to her, at her word of 2026-11-30. The dispatching session read the file and checked two of its quotes at their sources the same day (FAA P-8740-62's "between 80 and 90 mph" and USPA Category F's ground-speed sentence, both as quoted); the rest is as the agent reports it. Every reading below was made on 2026-11-30 US Central (2026-12-01 UTC). Nothing here is advice on what is safe or on exit separation.

## Read this first: what the session could and could not open

This session's network let me open only a short list of hosts: uspa.org, faasafety.gov, parts of faa.gov, archive.org, axis.tools and noaa.gov. Skydive Arizona's own site, Skydive Mag, Wikipedia, dropzone.com and every manufacturer and drop zone site failed to resolve (outside the session's allowed hosts), so none of them was read. The web search tool still returned summaries of some of those pages. A summary is not a reading, so nothing from a summary is in the table or the per-type sections; the leads are listed, without figures being relied on, under "Not found or not checked".

The plain result: **no pilot's operating handbook, flight manual supplement or operator page giving a sport jump-run airspeed for a named type was opened.** The published airspeeds I did read are one FAA pamphlet sentence about "Cessna" in mph, one USPA competition rule that names no type, and three US Army static-line drop speeds (UH-1H, C-47 and C-212). The Army figures are published and dated, but they are for military static-line jumps, not sport freefall jump runs. For the Twin Otter and the Skyvan, the two types Skydive Arizona flies most, I found no published jump-run airspeed at all.

One observation for the config, not a recommendation: the app's present 75 kt for the Cessna 182 sits inside the FAA pamphlet's "between 80 and 90 mph" for Cessnas (69.5 to 78.2 kt), but the pamphlet does not say indicated or true and does not name the model in that sentence.

## How the airspeed sources are graded

- **A**: the aircraft's own flight manual, POH or an approved jump supplement giving a jump-run or door-open speed. None found.
- **B**: a government or national-association publication that states a jump or drop speed (FAA, USPA, US Army). Found for four types, with the limits noted beside each.
- **C**: an operator's or school's page, or a trade article. None opened that gives an airspeed for a type.
- **D**: forum posts and unsourced lists. None used.
- **none**: no published figure opened.

## Summary table

Only figures read in an opened source are in this table. "nf" means not found in any source I opened; what I recall for those cells is in "From memory, unread" and nowhere else.

| Type | Engines (source) | Jumpers (source, context) | Door | Typical exit altitude | Jump-run airspeed, as the source words it | Grade |
|---|---|---|---|---|---|---|
| Cessna 182 | 1 piston, Continental O-470-U 230 BHP (182Q POH, 1978) | four occupants plus the pilot (USPA STC page, 182 to 182D) | Right door removed, or an in-flight door (USPA STC page; FAA P-8740-62) | nf for the type | "For Cessna, it is generally between 80 and 90 mph" = 69.5 to 78.2 kt; does not say indicated or true (FAA P-8740-62) | B, model not named in the sentence |
| DHC-6 Twin Otter | 2 turboprop, P&WC PT6A (training manual, 2010; NOAA, Series 300: PT6A-27) | 20 on board in a 2025 accident report (USPA); "up to 20 passengers" as built (training manual) | Side door (USPA); the two cabin doors are on the left (training manual) | nf | nf | none |
| Short SC.7 Skyvan | 2 turboprop, Garrett AiResearch TPE331-2-201A, 715 shp each (Series 3M, US Forest Service 1973) | 12 smokejumpers (Forest Service 1973); sport figure nf | Rear door, about 6 x 6 ft, opens inward in flight; USPA calls it a tailgate aircraft | nf | nf | none |
| Douglas DC-3 (military C-47) | 2 piston radial, P&W R-1830 (USAF C-47 flight manual, 1963) | 24 parachutists, military static line (FM 3-21.220) | "aft troop door"; "The aft DC-3 cargo door must be removed" (FM 3-21.220) | nf | "Personnel and cargo drops are normally made from 105 to 125 knots"; does not say indicated (FM 3-21.220, C-46/C-47 section) | B, military static line |
| Bell UH-1H "Huey" | 1 turboshaft, T53-L-13B; "single gas turbine engine" (TM 55-1520-210-10; FM 3-21.220) | "Up to 8 combat-equipped parachutists" (FM 3-21.220) | Open cargo doors on both sides; jumpers sit in the door (FM 3-21.220) | nf for sport; 1,500 ft AGL minimum drop altitude, military (FM 3-21.220) | "The indicated airspeed of the aircraft during jumps is not less than 50 knots or more than 70 knots" (FM 3-21.220) | B, military static line, stated as indicated |
| CASA C-212 | 2 engines, "twin-engine, high-wing" (FM 3-21.220); engine kind nf | 15 combat-equipped parachutists (FM 3-21.220) | Rear ramp plus a port troop door (FM 3-21.220); USPA calls it a tailgate aircraft | nf | "Aircraft speed during the jump is 90 to 110 knots"; does not say indicated (FM 3-21.220) | B, military static line |
| Cessna 206 | nf | nf | Side door with the horizontal stabilizer in line (USPA) | nf | Covered only by the FAA's "Cessna" sentence above | B, model not named |
| Cessna 208 Caravan | 1 engine (USPA: single-engine certificate); engine kind nf | 14 on board in a 2025 accident report (USPA) | Side door, stabilizer in line; lights beside the door (USPA) | nf | nf | none |
| PAC 750XL | 1 engine (USPA); engine kind nf | nf | Side door, stabilizer in line (USPA) | nf | nf | none |
| Pilatus PC-6 Porter | 1 engine (USPA); engine kind nf | nf | nf | nf | nf | none |
| Beechcraft King Air | nf | 10 skydivers on board in a 2019 accident report (USPA) | Side door, stabilizer in line (King Air 90, USPA) | nf | nf | none |
| Beechcraft 18 | nf | nf | nf | nf | nf | none |
| Hot-air balloon | none | nf | none | nf | No jump run: USPA's article calls the exit "dead air" | not applicable |

For exit altitude the only figure read is general, not by type: jump altitude "generally ranges from 10,000 AGL to 15,000 AGL" (FAA P-8740-57). Time to climb was not found for any type.

Not covered at all, because nothing about them was in any source I could open: Beech 99, Let L-410, Quest Kodiak, Dornier Do 28 G92, the turbine DC-3 (BT-67) and the re-engined "Super" Otters and Skyvans.

## Sources opened that apply to every type

- **FAA pamphlet P-8740-62, "Flying for Skydive Operations"**, written with USPA. Read as text from the PDF. The text carries no date; the PDF file was created 2016-09-15. It says: "Every jump plane has a target speed for the jump run. For Cessna, it is generally between 80 and 90 mph." Also: "Airspeed limitations related to door use, which must be placarded. Speed limitations for Cessnas are usually between 80-110 mph for door opening or flight with the door open" (69.5 to 95.6 kt), and "Many jump planes with a rear door can have their aft CG exceeded if many jumpers mass in or near the door on a jump run." It ends: "The information contained in this pamphlet does not supersede the material contained in the Pilot's Operating Handbook or your Aircraft Flight Manual." https://www.faasafety.gov/files/gslac/library/documents/2016/Sep/120445/Flying%20for%20Skydive%20Operations.pdf
- **FAA pamphlet P-8740-57, "Skydiving and Parachute Operations"**. "A typical climb pattern has the jump aircraft quickly leaving the airport traffic pattern and climbing to the jump altitude, which generally ranges from 10,000 AGL to 15,000 AGL." No aircraft type is named. https://www.faasafety.gov/files/gslac/library/documents/2016/Sep/120446/Skydiving%20and%20Parachute%20Operations.pdf
- **FAA Advisory Circular 105-2E, "Sport Parachuting", 12/4/13**, read in USPA's copy. It lists jump pilot training topics, among them "Low-speed operations for jump runs" and "Configuration for jump run and jumper exit including procedures for tail strike avoidance", with no speeds. Its Appendix 2 says the earlier AC 105-2D "provided a list of aircraft" with approved door-removal procedures, that the list "did not include all the aircraft currently used in skydiving operations", and that it has been dropped: the limits now live in each aircraft's "FAA-approved Aircraft Flight Manual (AFM) or a FAA-approved Supplemental Type Certificate (STC)". So the FAA itself points to the flight manual or the STC for a type's door and speed limits. https://www.uspa.org/LinkClick.aspx?fileticket=KfUJK8W0ibM%3d&portalid=0
- **USPA SIM 4-7 C** (exit separation): 1,000 ft between solo jumpers, "at least 1,500 feet of ground separation between small groups". No seconds, knots or aircraft types. https://www.uspa.org/sim/4-7
- **USPA Category F** (online ground school): "Subtract the speed of the headwind on jump run from the airspeed of the aircraft to determine the ground speed", and a table of ground speed from 115 down to 50 knots against seconds for 1,000 ft and 1,500 ft. It names no aircraft type and does not mention indicated or true airspeed. https://www.uspa.org/skydiveschool/f
- **USPA "Avoiding Deployment Collisions", Safety Check, 2017-07-01**: ground speed depends on "the upper winds, exit altitude and temperature, and the airplane's indicated airspeed vs. true airspeed", and "The plane's GPS provides ground speed data, and the pilot can relay that speed to the jumpers during jump run." https://www.uspa.org/avoiding-deployment-collisions
- **USPA National Accuracy Landing Championships rules, 1.12.2**: "Aircraft speed at time of exit must not exceed 87 knots (100 mph) indicated." A competition rule for one discipline, naming no type; the only USPA text I found that states an exit airspeed as indicated. https://www.uspa.org/LinkClick.aspx?fileticket=eTQ9F_YtxJA%3D&portalid=0
- **USPA SIM 4-6, Aircraft**: "The smallest aircraft used for student jumping should be able to carry the pilot and at least three jumpers." "Everyone should always approach a fixed-wing aircraft from behind the wing and always approach a helicopter from the front or the side". https://www.uspa.org/sim/4-6
- **USPA SIM glossary**: "AIRCRAFT Any machine or device, including airplanes, helicopters, gliders, balloons, etc., capable of atmospheric flight." "JUMP RUN The flight of the aircraft prior to exit, generally following a predetermined path." https://www.uspa.org/sim/glossary
- **USPA "Help a Pilot Out", Jim Crouch, 2024-03-04**: on jump run the pilot is "reducing power to slow the airplane to a designated airspeed". No figure. https://www.uspa.org/help-a-pilot-out
- **USPA "Formation Flying 101", Chris Schindler, 2014-12-09**: opened; it gives no airspeed in knots or mph. https://www.uspa.org/formation-flying-101-a-guide-for-jump-pilots
- **USPA "Wingsuit Progression Part 2: Exits", Matt Gerdes and Taya Weiss, 2018-07-01**: "This varies with aircraft type, but in general turbine power should be reduced (cut)" and "flaps should be at least partially down (varies with aircraft)". No figure. https://www.uspa.org/wingsuit-progression-part-2-exits
- **USPA "Jump-Run Emergencies", Annette O'Neil, 2020-04-01**: the door and tail facts quoted in the type sections. https://www.uspa.org/jump-run-emergencieswhat-you-the-jumper-can-do-to-keep-body-and-soul-together
- **US Army FM 3-21.220, "Static Line Parachuting Techniques and Training", 23 September 2003**, read as the scanned text on archive.org. Its Table 20-1, "recommended drop speeds", gives for the UH-1 "50 to 70 knots", optimum 70 knots (the scan has a dash where I wrote the comma). The manual has no section on, and my search of its text found no mention of, the Twin Otter, the Skyvan, the Caravan, the Porter or any Cessna. https://archive.org/stream/ost-military-doctrine-fm3_21x220/fm3_21x220_djvu.txt

## Per type

### Cessna 182

- Maker and engine: Cessna Aircraft Company; the 182Q of 1978 has one Teledyne Continental O-470-U, "230 BHP at 2400 RPM", a piston engine. Read in the 182Q Pilot's Operating Handbook dated 1 October 1978 (scanned text). The FAA pamphlet also names "The C182's Continental O-470". Variants differ: this is the 182Q; jump 182s are often older models, which I did not read. https://archive.org/stream/cessna-192-poh/C182-POH_djvu.txt
- Jumpers: USPA's STC for the "182 through 182D" installs floor-level seat belt brackets for four occupants plus the pilot (the fetch tool's summary of the page, not a checked quote). https://www.uspa.org/dz-management/stcs-for-sale
- Door: USPA's STCs remove the right door on the 172, 182 and 182A, and the left or right door on the 182E (same page). The FAA pamphlet describes an in-flight door: "A Cessna's inflight door can be closed with a yaw maneuver that will need to be practiced."
- Exit altitude and climb time: not found for the type. From the 182Q handbook, for a rough idea of climb only: rate of climb at sea level 1010 FPM, a book figure at sea level, not a time to jump altitude.
- Jump-run airspeed: "For Cessna, it is generally between 80 and 90 mph" (69.5 to 78.2 kt). The pamphlet says it focuses on the 182 ("The Cessna 182 is the most common jump plane in use, so we will focus on this particular aircraft throughout the pamphlet"), but the sentence says "Cessna", gives mph, and does not say indicated or true. Grade B. For scale, the 182Q handbook gives power-off stall speeds (CAS) of 56 knots flaps up and 50 knots flaps down, and the pamphlet asks for "a healthy margin above stall speed".
- Separation and spotting: "For the many skydivers who jump from Cessna 182s or Cessna 206s at their local drop zones, group separation is not much of an issue" (USPA Safety Check, 2017). The stabilizer "will be in direct line of collision if a canopy deploys while the jumper is in the door", "especially true of the Cessna 182/205/206" (USPA, 2020). "In a Cessna 182, the weight shifts to the right landing strut" at climb-out (USPA, 2024).

### de Havilland Canada DHC-6 Twin Otter

- Maker and engines: "The DHC-6 Twin Otter is an unpressurized, all metal, high wing, twin turboprop aircraft", "powered by two Pratt & Whitney Canada PT6A series engines". Series 100 (serials 6 to 115), 200 (116 to 230) and 300 (231 to 844). Read in a DHC-6 Pilot Training Manual, Revision 5.0, November 2010, marked "for training purposes only" (scanned text). https://archive.org/stream/dhc-6-ptm/DHC-6%20Pilot%20Training%20Materials/DHC-6%20PTM_djvu.txt
- NOAA's Series 300: engines "United Aircraft of Canada Limited PT6A-27"; operational airspeed "80-160 knots" (not said to be indicated); normal cruise 130 kt; rate of climb 1,600 feet per minute. Page last modified Aug 13, 2025. This is a survey aircraft, not a jump plane. https://www.nohrsc.noaa.gov/snowsurvey/twin_otter.html
- FAA registry, one airframe (N128WJ, built 1968): manufacturer "DEHAVILLAND", model "DHC-6 TWIN OTTER", "Fixed Wing Multi-Engine", "Turbo-prop". https://registry.faa.gov/AircraftInquiry/Search/NNumberResult?nNumberTxt=N128WJ
- Jumpers: the training manual says "up to 20 passengers depending on seating configuration" and that "Paradrop seats are configured with bench style seats along each side of the cabin". USPA reported that in 2025 "a De Havilland Twin Otter went down with 20 jumpers onboard" (Michael Knight, 2025-10-15). A wingsuit article gives an example load: "A Twin Otter load contains 11 wingsuit pilots in four groups." No source I opened states the usual sport load. https://www.uspa.org/life-saving-factors-in-aircraft-accidents
- Door: "On the left of the aircraft there are two doors that access the cabin. There is the rear left cabin door and the forward left cabin door." (training manual). USPA calls them "side-door aircraft such as Twin Otters" and writes of a "left door aircraft" (Ed Lightle, 2024-08-03). Which of the two doors is the jump door is not stated in what I read. https://www.uspa.org/exit-fundamentals-for-new-big-way-jumpers
- Exit altitude, climb time: not found.
- Jump-run airspeed: **not found in any opened source.** Grade: none.
- Variants: nothing read on the -100, -200 and -300 differing on jump run, nor on "Super Otter" engine conversions.

### Short SC.7 Skyvan

- Maker and engines: "manufactured by Short Brothers and Harland Limited, Queen's Island, Belfast"; "powered by two Garrett AiResearch TPE 331-2-201A turboprop engines developing 715 shaft horsepower each". This is the Series 3M military version. Read in US Forest Service Equipment Development and Test Report 5700-11, "Flight Evaluation of Short Brothers and Harland Limited SC7 Military Skyvan - Series 3M", June 1973 (scanned text). https://archive.org/stream/CAT75662333/CAT75662333_djvu.txt
- Jumpers: "The aircraft can carry up to 12 fully equipped smokejumpers" (same report). Smokejumpers carry far more gear than sport jumpers, so this is not the sport load. Sport load: not found in an opened source.
- Door: "an inward opening, one-piece rear-loading door that can be opened during flight. The approximate dimensions of this opening are 6 x 6 ft." USPA: "A premature deployment on jump run in a tailgate aircraft (e.g., a Skyvan or a CASA) will usually result in the jumper making a safe-but-awkward exit at altitude."
- Speeds read, none of them a jump-run speed: "Stall speed from the power approach was 40-45 KIAS"; the rear door was opened in test "At 140 KIAS"; it can "cruise at 145 knots true airspeed".
- Jump-run airspeed: **not found.** Grade: none.
- A related figure that is not the Skyvan: the Army manual covers the C-23B/B+ Sherpa, "a twin-engine, nonpressurized, turboprop aircraft" that is not the SC.7 (see "From memory, unread"), with "Standard drop altitude and speed is 1,500 feet AGL at 105 knots" and "Only over-the-ramp procedures are authorized for static line personnel parachute operations". It shows what a published ramp-aircraft drop speed looks like; it should not be read as the Skyvan's.
- Separation and spotting: tailgate exit, so there is no tail behind the door (USPA, above). The FAA pamphlet notes of rear-door aircraft generally that the aft centre of gravity can be exceeded "if many jumpers mass in or near the door on a jump run" (FAA P-8740-62).

### Douglas DC-3 (C-47)

- Maker and engines: the USAF flight manual for the C-47 (T.O. 1C-47-1, 15 March 1963) heads its charts "ENGINE(S): (2) R-1830-90C" and describes the engines as "radial, air cooled" Pratt and Whitney R-1830-90C, -90D or -92 (the scan is broken in that sentence, so the model list is my reading of it): two piston radials. The Army manual: "The DC-3 is the civilian version of the C-47 Skytrain. Like the C-47, the DC-3 is a twin-engine, short-range transport aircraft." https://archive.org/stream/to-1-c-47-1-flight-manual-usaf-series-c-47/TO%201C-47-1%20Flight%20Manual%2C%20USAF%20Series%2C%20C-47%2C%20A%2C%20B%2C%20D%2C%20HC-47%2C%20C-117%2C%20A%20%2C%20B%2C%20C%3B%20Navy%20Series%20R4D-1%2C%20C-47H%2C%20C-47J%2C%20TC-47K%20Aircraft_djvu.txt
- Jumpers: "A total of 24 parachutists can be jumped from the DC-3 using the aft troop door." That is a military static-line load with equipment. "Contract DC-3 aircraft are not rigged with paratroop seats or with individual seat belts. Jumpers are required to sit on the floor." (FM 3-21.220, Section VI). The sport load was not found in an opened source.
- Door: the "aft troop door"; "The aft DC-3 cargo door must be removed and rigged for jumping" (FM 3-21.220). Which side it is on is not in the passages I read.
- Jump-run airspeed: in the manual's C-46 and C-47 section, "Personnel and cargo drops are normally made from 105 to 125 knots", and "When possible during personnel drops, propeller RPM should be reduced to lessen the blast effect on the jumpers." The DC-3 section says C-47 procedures apply. It does not say indicated. Grade B, military static line; a sport jump run may be flown slower or faster and I found nothing published on that.
- In sport use: at Skydive Arizona a "DC-3 10-Way Speed Money Meet" had "six rounds, two each from a DC-3, a Skyvan and a Twin Otter" (USPA, Jim McCormick, 2019-03-01; the original has a dash where I wrote the comma). https://www.uspa.org/uspa-news/ten-way-speed-makes-a-comeback
- Variants: nothing read on the turbine BT-67.

### Bell UH-1 "Huey"

- Maker and engine: the Army operator's manual for the UH-1H/V, TM 55-1520-210-10, 15 February 1988, says they "are thirteen-place single engine helicopters", "The maximum gross weight is 9500 pounds", the engine is the T53-L-13B, and seats can be fitted "to accommodate from one to eleven personnel besides the pilot and copilot". The Army parachuting manual: "The Army's UH-1H is powered by a single gas turbine engine; the USMC UH-1N has two gas turbine engines." Neither text I read names Bell as the maker. https://archive.org/stream/tm-55-1520-210-10-operators-manual-uh-1-h-v-february-1988/TM55-1520-210-10%20-%20Operators%20Manual%20-%20UH-1H%26V%20-%20February%201988_djvu.txt
- Jumpers: "Up to 8 combat-equipped parachutists can jump from the UH-1H/UH1-N, consistent with weight limitations" (FM 3-21.220, Chapter 17).
- Door: "the open doors on both sides of the fuselage"; on the command SIT IN THE DOOR jumpers "take sitting positions in the door with feet together outside the cargo compartment", four to each side.
- Airspeed: "The indicated airspeed of the aircraft during jumps is not less than 50 knots or more than 70 knots. The minimum drop altitude is 1,500 feet AGL." Table 20-1 repeats "50 to 70 knots", optimum 70 knots. Grade B: published, dated, and stated as indicated, but for military static-line jumps from the H model. The operator's manual itself (paragraph 4-35, Parachute Operations) gives no speed: it sends crews to TM 57-220, the parachuting manual's older number, before parachute operations.
- What changes spotting: the forward speed is low and is the pilot's choice, not a fixed jump-run speed. The Army manual's rule of thumb: "To determine the amount of forward throw for rotary-wing aircraft, divide the drop speed of the aircraft in half. This yields the forward throw in meters. (For example, an aircraft flying at 70 knots would have a forward throw of 35 meters.)" For sport wingsuit exits a USPA profile says: "A lot of people think the heli should come to a hover, however it's actually the opposite of what you want them to do. The best thing to do is have a forward speed around 30 knots" (Brandon Mikesell, 2021-12-01; helicopters in general, wingsuits only). So two published figures for helicopters disagree by purpose: 50 to 70 knots indicated (Army static line, UH-1H) and about 30 knots (one wingsuit pilot's advice, no type named). https://www.uspa.org/uspa-news/brandon-mikesell-d-36904
- In sport use: at Skydive Sebastian's Invasion boogie jumpers made "nearly 2,500 skydives from 148 loads out of Twin Otters and a CASA, Huey helicopter and biplane" (USPA, Amanda Smalley, 2018-03-01). https://www.uspa.org/about-uspa/uspa-news/invasion-provides-something-for-everyone
- Variants: only the UH-1H (one engine) and a mention of the UH-1N (two) were read. Civil Bell 204/205 versions were not.

### CASA C-212

- "The C-212 is a twin-engine, high-wing, multipurpose light transport designed for operations involving short, rough airfields. The aircraft can transport 24 personnel in a troop lift mode and 15 combat-equipped parachutists in the airdrop mode using the port door. Troops are loaded over the ramp." "Aircraft speed during the jump is 90 to 110 knots." (FM 3-21.220, Section VII; does not say indicated.) Grade B, military static line.
- USPA names it with the Skyvan as a tailgate aircraft, and writes "Regardless of whether you are jumping from a Cessna 182, a CASA 212 or something in between" (2024), which I read as naming the two ends of the sport fleet by size. Engine kind and the sport load were not found in an opened source.

### Cessna 206, Cessna 208 Caravan, PAC 750XL, Beechcraft King Air

- All four are side-door aircraft with the tail in line with the door: "The horizontal stabilizer of the Cessna family (182, 205, 206, 208 Caravan, 210), the PAC 750XL and the King Air 90 will be in direct line of collision if a canopy deploys while the jumper is in the door." (USPA, 2020).
- Single engine: "If you are jumping out of a Caravan, Porter, Cessna 182 or PAC750XL, your pilot has at least a single-engine" commercial certificate; "If you are at a DZ with a Twin Otter or Skyvan, your pilot is at least a multi-engine-rated commercial pilot." (USPA, Chas Hines, 2018-06-26.) https://www.uspa.org/the-front-office-becoming-a-jump-pilot
- Caravan: exit signal by "lights beside the door in a Cessna Caravan" (USPA, 2024); "a Cessna Caravan went down with 14 jumpers" (USPA, 2025-10-15).
- King Air: "a Beechcraft King Air with 10 skydivers on board crashed shortly after takeoff" (USPA, 2019-06-24). https://www.uspa.org/us-skydiving-suffers-most-devastating-loss-since-1995
- Jump-run airspeed: nothing published was opened for the Caravan, the PAC 750XL or the King Air. The 206 is covered only by the FAA's "Cessna" sentence.
- The Grand Caravan was not distinguished from the Caravan in anything I read.

### Pilatus PC-6 Porter and Beechcraft 18

- Porter: single engine (USPA, above). Skydive Arizona had "a Pilatus Porter" in 2020 (USPA, below). Nothing else read.
- Beech 18: "a Beechcraft-18" flew at Skydive Arizona's year-end event (USPA, 2025, below). Nothing else read.

### Hot-air balloons

- "sport skydivers still regularly parachute from balloons", "USPA requires a B license or higher to make a balloon jump", and "skydiving into dead air heightens the sense of freefall" (USPA, Jerry Kuntz, 2022-02-07). I did not find the B-license rule in the SIM itself; the SIM pages I read (4, 4-6, 4-7) do not mention balloons. http://www.uspa.org/about-uspa/uspa-news/visitors-from-cloudlandthe-daredevil-heritage-of-parachuting
- What changes: there is no jump run and no airspeed, so separation in seconds from ground speed has no meaning for it. That follows from "dead air" and from what a balloon is; no source I opened says it in those words.

## How common each is: the evidence

No fleet survey by type was opened. What I read:

- FAA P-8740-62: "In the United States today, there are over 300 active skydiving centers and clubs. Throughout the US, these 'drop zones' operate over 500 skydiving aircraft, referred to as jump planes. The Cessna 182 is the most common jump plane in use". Undated in the text (PDF file created 2016-09-15). This is the one plain statement of "most common" from a government source.
- USPA, reprinting Paul Bertorelli from AVweb, 2019-08-01: from USPA's data on its member drop zones, "58 percent of the U.S. skydiving fleet is composed of pistons, and 42 percent are turbines." There are 220 USPA Group Member drop zones and "Some 45 U.S. drop zones aren't Group Members." The piston accidents are "nearly uniformly 182s with a few 185s and 206s". A piston and turbine split, not a count by type. https://www.uspa.org/whats-to-be-done-about-skydiving-aircraft-crashes
- USPA: "Most jump aircraft, of course, are not tailgates." (2020.)
- Proxy, accident mix: USPA's summary of 2017 lists seven accidents: four Cessna 182s, one Cessna 206, one Twin Otter, one Caravan (the tally is the fetch tool's count of the accidents the article lists). Accidents are not a fleet count, and pistons are over-represented in them by Bertorelli's figures. http://www.uspa.org/about-uspa/uspa-news/skydiving-related-aircraft-accidents-1
- Proxy, which types USPA names in passing as what jumpers meet: Cessna 182, 206, Caravan, PAC 750XL, Porter, King Air, Twin Otter, Skyvan, CASA 212 (the articles above).
- USPA's drop zone directory lists each drop zone's aircraft, so a count by type could be made from it. I opened the locator and one detail page, but their content is filled in by script and none of it reached me, so no count was made. https://www.uspa.org/dzlocator and https://www.uspa.org/DZdetails?accountnumber=301743
- Not opened: a Skydive Mag article which, by the search tool's summary, gives counts for USPA group member drop zones (see below).

## Skydive Arizona's fleet, as it says

**Skydive Arizona's own website could not be opened from this session** (the host did not resolve: it is outside the session's allowed hosts). So I cannot quote the drop zone itself with a URL. What follows is what USPA has published about it, and one school on its airfield.

- USPA, Doug Garr, 2020-07-01, on the International Skydiving Hall of Fame's inductees: "Today, the DZ can provide up to 500 skydives an hour from its five Twin Otters, seven Skyvans, a Pilatus Porter and a DC-3." https://www.uspa.org/home/artmid/565/articleid/7012/mediaid/6147
- USPA, Wendi Corbin, 2025-03-23, on the Fly Hard event: "Many types of aircraft, including Twin Otters, Skyvans, a Beechcraft-18, a DC-3 and a helicopter" operated continuously, and for the next year "the DZ planning to fly six Otters all day". The helicopter's type is not named. https://www.uspa.org/jumpers-fly-hard-at-eloy
- USPA, 2019-03-01: jumps from a DC-3, a Skyvan and a Twin Otter at a meet "hosted by Skydive Arizona in Eloy" (above).
- AXIS Flight School, "at Skydive Arizona" by its own page title, publishes an exit separation calculator. It opens on a ground speed of 80 kts and a separation of 1,000 ft, and says of ground speed: "The speed of the aircraft over ground in knots. You should be able to get this information from the pilot." That 80 is a ground speed the reader is meant to change, not an airspeed for any aircraft. https://axis.tools/tool_Exit.php
- AXIS also runs a page tracking manifest calls at Skydive Arizona; when I opened it, it showed no load or aircraft names. https://axis.tools/tool_Calls.php

## From memory, unread

Everything in this section is my recollection. None of it was found in a source in this task. It is here so the maintainer knows what to look for, and it should not be shown by the app or copied into a config as it stands.

- Jump-run indicated airspeeds as I recall them being quoted by jump pilots: Cessna 182 about 70 to 80 kt (often said as "80 mph"); Cessna 206 about 75 to 85 kt; Caravan about 80 to 85 kt; PAC 750XL about 80 to 85 kt; Twin Otter about 80 to 90 kt with some flap; Skyvan about 90 to 100 kt; King Air about 90 to 110 kt, the fastest of the common types; Porter about 60 to 75 kt; DC-3 about 90 to 100 kt; CASA 212 and Let L-410 about 90 to 100 kt.
- Usual sport loads as I recall them: Cessna 182 four jumpers; Cessna 206 five or six; Caravan about 14 or 15 and Grand Caravan about 17 or 18; PAC 750XL about 17; Porter about 9 or 10; King Air 90 about 13 or 14; Beech 99 about 14 or 15; Kodiak about 14 or 15; Dornier G92 about 15; Let L-410 about 17 to 19; Twin Otter 22 or 23; Skyvan 20 to 23; CASA 212 about 30 or more; DC-3 about 40; Huey about 8 to 10; a balloon basket a handful.
- Usual exit altitudes as I recall them: piston Cessnas about 9,000 to 10,500 ft AGL; turbines about 13,000 to 14,000 ft AGL; helicopters and balloons usually hop-and-pop heights of about 3,000 to 6,000 ft AGL.
- Rough climb times as I recall them: a loaded 182 about 20 to 30 minutes to 10,000 ft; a Caravan about 15 to 20 minutes to 13,000 ft; a Twin Otter or PAC 750XL about 12 to 15 minutes; a King Air about 10 minutes.
- Identity facts not confirmed by an opened source: Bell is the maker of the UH-1; the Cessna 206 is a single piston; the Caravan (P&WC PT6A), PAC 750XL (PT6A) and turbine Porter (PT6A) are single turboprops; the King Air and Beech 99 are twin turboprops (PT6A); the Beech 18 is a twin piston radial; the CASA 212 and Skyvan in sport use have Garrett TPE331 turboprops; the Let L-410 is a twin turboprop; the Kodiak is a single turboprop; the Dornier Do 28 G92 is a twin turboprop conversion; the BT-67 is a DC-3 re-engined with PT6A turboprops; "Super Otter" usually means a Twin Otter with PT6A-34 engines; the C-23 Sherpa derives from the Short 330, not from the SC.7.
- Doors as I recall them: Caravan and PAC 750XL a roll-up door at the left rear; King Air a left rear door; Porter a large sliding door on the right; Twin Otter the left rear door; Let L-410 and Kodiak left rear; CASA 212 the rear ramp.
- A ramp or tailgate lets several jumpers leave at once, and a King Air's faster jump run shortens the seconds for a given distance. Both are things I recall being taught, not things I read here.

## Not found or not checked

Hosts that could not be opened from this session (they did not resolve, which here means outside the allowed hosts), with what the search tool's summary said was there. None of this was read by me, and I give no URLs for pages I did not open:

- **Skydive Arizona's own site** (skydiveaz.com), pages titled "Aircraft Policies" and "About". Summary: it calls its fleet the world's largest for skydiving, with six Twin Otters and seven Skyvans, each carrying 23 jumpers, and a DC-3 and a Beech 18 for special events; seat belts come off at 1,500 ft; the Skyvan door stays closed until a yellow light. Not opened, so not quoted.
- **dropzone.com's listing for Skydive Arizona**. Summary: 5 Twin Otters, 7 Skyvans, 1 DC-3, 1 Pilatus Porter. Another directory's listing, by summary: 4 Super Twin Otters, 5 Super Skyvans, a Porter and hot-air balloons. A history page, by summary: the DC-3 takes an occasional load of 43. The counts disagree with each other and with the drop zone's own page as summarised.
- **Skydive Mag** (skydivemag.com), "When Planes Fail". Summary: counts for USPA group member drop zones of 255 Cessna 182s, 113 Caravans and 56 Cessna 206s. If that holds up when read, it is the count by type this note lacks. A second article there, "Jump Run for Wingsuits", by summary says most jump aircraft can be slowed below 90 KIAS and discusses power cuts by type.
- **Wikipedia**: not reachable; not used for any fact.
- **faa.gov's own copy of AC 105-2E**: the server answered 403 to the fetch tool. I read USPA's copy of the same circular instead.
- **archive.org's download mirror**: the session proxy refused it (403). I read the same scanned text on archive.org's own full-text pages; see the assumptions.
- **NTSB's 2008 special investigation report on parachute jump operations, EASA's and Finland's operations manual for parachute clubs, BLM smokejumper checklists on nifc.gov, AOPA's "Diver Driver" article, diverdriver.com**: all turned up in searches; none on a host I could open.

Looked for and not found in what I could open:

- A jump-run airspeed for the Twin Otter, Skyvan, Caravan, PAC 750XL, King Air, Porter or Beech 18 from any published source.
- Any flight manual, POH supplement or STC text giving a door-open or jump-run speed for a named type. The DHC-6 training manual was searched for "parachut", "skydiv" and "jump" and showed only the seat layout; I did not complete a search of it for door-removed operations, so that is unchecked, not absent.
- Time to climb to exit altitude for any type, and a typical exit altitude by type.
- Whether any sport source states its jump-run speed as indicated or true. Only the USPA accuracy rule and the Army UH-1H paragraph say "indicated".
- USPA's three aircraft documents. USPA's resources page names a "Flight Operations Handbook template, originally by Ray Ferrell" that "includes sections on several popular skydiving aircraft", a "Jump Pilot Training Syllabus" by Chris Schindler, and a "USPA Skydiving Aircraft Operations Manual", but the page as fetched carries no link to any of them and says to contact USPA Government Relations. These are the likeliest USPA home for type-by-type figures. https://www.uspa.org/dz-management/dzo-and-jump-pilot-resources
- FAA type certificate data sheets for each type (engines, seats, speed limits). The FAA's document system answered, but it needs a script and document identifiers I did not have; not read.
- Beech 99, Let L-410, Quest Kodiak, Dornier Do 28 G92, BT-67: nothing in any opened source.

## Assumptions and deferrals

Assumptions:

1. Where the fetch tool could not decode a PDF (the two FAA pamphlets, AC 105-2E, USPA's rules), I fetched the same URL with curl and read it through pdftotext without saving a file. I count that as opening the page.
2. After the proxy refused archive.org's download mirror, I read the same scanned text on archive.org's own full-text pages, which are on the allowed host. I took that as an ordinary page on an allowed site, not as a way round a block. If the maintainer reads it otherwise, the items affected are the Army manual, the Forest Service Skyvan report, the UH-1H and C-47 manuals, the Cessna 182Q handbook and the DHC-6 training manual.
3. The archive.org texts are machine-read scans. I quoted them as they read and did not view the page images, so a quote can carry a scanning error. One figure I left out for that reason: the 182Q's service ceiling was garbled.
4. Quotes from USPA web articles are as the fetch tool returned them (it reads the page with a small model and returns the passages asked for). Those I pulled directly as text, and so checked myself, are the two FAA pamphlets, AC 105-2E, the accuracy rule, SIM 4-6, the SIM glossary, the AXIS page, the FAA registry page and all archive.org texts. The rest rest on the tool's extraction.
5. I treated the Army's C-47 figures as applying to the DC-3 because the Army manual says the DC-3 is the civilian version and that C-47 procedures apply.
6. I treated the FAA pamphlet's "Cessna" as covering the 182 because the pamphlet says it focuses on the 182.
7. The FAA pamphlets carry no date in their text. 2016-09-15 is the PDF file's creation date only.
8. Military static-line drop speeds are recorded as published facts about the airframes. I did not assume they are the speeds a sport operator flies.
9. Where the original has an em dash I wrote a comma or "to" and said so.

Deferrals, for the maintainer to decide or assign:

1. Read Skydive Arizona's own pages on its aircraft and quote them with the URL. Needs its host allowed in the session's network settings, or a reading by hand. Until then this note has no statement by the drop zone itself.
2. Ask Skydive Arizona, or its pilots, for the jump-run indicated airspeed of the Twin Otter and the Skyvan, dated and attributed, as was done for the club's 182. No published figure was found for either.
3. Get USPA's Flight Operations Handbook template and Skydiving Aircraft Operations Manual from USPA Government Relations and read their aircraft sections.
4. Read the Skydive Mag article with the fleet counts, and USPA's drop zone directory in a browser, to settle which types are most common by count.
5. Read the FAA type certificate data sheets for the identity facts now sitting in "From memory, unread".
6. Read a flight manual supplement or jump-door STC for at least the Twin Otter, Caravan and King Air for a door-open speed limit.
7. Types left with nothing read: Beech 99, Let L-410, Kodiak, Dornier G92, BT-67, re-engined Otters and Skyvans, Grand Caravan as distinct from Caravan, civil Bell 204/205, UH-1 models other than the H.
8. Climb times and typical exit altitude by type: not found; not pursued beyond the sources above.
9. Whether USPA's B-license rule for balloon jumps is in the SIM, and where: a search of the SIM for "balloon" would settle it.
10. Hosts that would have to be allowed for a second pass: skydiveaz.com, skydivemag.com, dropzone.com, wikipedia.org, ntsb.gov, easa.europa.eu, nifc.gov, aopa.org, diverdriver.com, and the manufacturers' sites.
