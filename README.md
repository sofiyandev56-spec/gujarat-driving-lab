# Gujarat Driving Lab · Gandhinagar GJ‑18

Unofficial four-wheeler practice for phones, tablets and computers. No affiliation with an RTO or vehicle manufacturer. [Launch the simulator](https://gujarat-driving-lab.vercel.app/)

## Verification scope

The [Gujarat Commissionerate ADTT listing on a development host](https://cotransportnew.devitsandbox.com/services/automated_driving_test_track) and [linked tutorial description](https://www.youtube.com/watch?v=iaWYG3axHa8) support the four exercises. The parameters link on that listing has no destination. No current GJ‑18 survey, exam sequence, time limits or numerical grading sheet was available to verify. The user diagram determines this route. Use the results to compare practice attempts only.

## Technical assessment • M1
Empty Git main branch, no source, scripts, assets or framework. Node 25, npm and Chrome available. Use native modules, Three.js and Node tests. Separate deterministic rear axle dynamics, road surface queries, rules, rendering and DOM controls. Challenges include tracing junctions, visual occlusion, reversing and validating unscaled geometry. Test each layer with Node then exercise Chrome before release.

Diagram coordinates in pixels. Start bottom right, north then west over ramp, south alongside bay, enter lower crossing, loop through eight, approach lower spur and reverse to upper spur then exit southeast. Exclude narrow separate two-wheeler course from driving. No surveyed widths, elevation, barrier or timing data. Assume 15 px/m from drawn cars, approximate road half width 37 px, ramp 10%, decorative cones. Calibrate before real assessment.
## M2–3
Node checks pass for acceleration, braking, reverse, Ackermann angles and outer wheel radii. All vehicle dimensions and dynamic coefficients are estimates pending variant verification. Fixed 120 Hz bicycle model with friction-limited curvature and damped pitch.
## M4
Indexed spline segments with 21 footprint samples. Tests for lateral contact, elevation and rollback pass. No separate obstacle geometry shown in drawing.

## M5–8
Camera transforms follow one shared pose. Section starts, grade stop, parking hold, reset, unsafe shifts and final gate tested. Practice uses isolated sections. Full assessment links gates in diagram order.
[CMVR Rule 15, Ministry chapter II](https://morth.gov.in/sites/default/files/CMVR-chapter2_0.pdf#page=8) verifies national competencies for hill starts without rollback, signalling and controlled reversing. Gujarat ADTT local grading, limits, sequence and test tolerances unverified. All gates, 0.6 s holds, 30 cm rollback allowance, 10 degree parking tolerance and immediate boundary failure are simulator choices. Signals logged for review only. No official result.

## Pages, search and hosting

index.html holds the home page text so search engines and browsers without WebGL can read it. src/boot.js then loads the simulator. guide/index.html is the test track guide. Links such as `/#reverse-s` open one exercise directly.

vite.config.js draws the track map from src/course.js and writes robots.txt and sitemap.xml. If the site moves to its own domain, change `site` there. Every canonical link, share image and sitemap entry follows it. vercel.json sets caching and clean addresses.

Phones and tablets get an on-screen wheel, pedals, gear selector and latching handbrake (src/touch.js). Run `npm run touch` against the production preview to check multi-touch driving, the Back button, non-Latin keyboards and the page shown without WebGL.

The hill stop accepts either the front bumper at the yellow stripe or the rear axle over the marker. Driving past it without stopping ends the run.

## Run locally

Use a current Node release compatible with Vite 7 (tested with Node 25), npm, and a browser with WebGL 2. Run `npm ci`, then `npm run dev`. Open the localhost URL Vite prints. Use `npm run build` to create the static dist directory. No server database or keys required.

![Vehicle at the entry](home.jpg)

Choose Start driving, select an automatic and choose Practice or Exam. The first pedal input starts the clock. Yellow marks the next gate, blue marks the car. Gates use the rear axle as reference. Stop on the uphill approach, then hold Space and apply W before releasing Space. Pass the bay, reverse in, straighten, and leave clearance ahead before pulling out. At the lower spur stop and select R. After backing through the S, stop and select F to leave. Best passing practice times are saved locally by car and exercise.

| Input | Action |
| --- | --- |
| W / S or vertical arrows | Accelerator / brake |
| A / D or horizontal arrows | Steer |
| P, R, N, F | Park, reverse, neutral, drive while stopped |
| Space | Hold handbrake |
| Q / E | Toggle indicators |
| H | Horn (local WAV) |
| C / Escape | Camera / pause |

## M9–10

![Cockpit](seat.jpg)
![Overhead](road.jpg)

- src/physics.js defines the three configurations and fixed-step updates. The [Creta manual](https://www.hyundai.com/content/dam/hyundai/in/en/data/connect-to-service/owners-manual/2025/creta%26cretanline-Jan2024-Present.pdf#page=34) supports the 4.33 m length and 2.61 m wheelbase. Treat other values as approximations.
- src/course.js defines road coordinates, surface height and footprint queries. src/session.js handles scoring and event records. src/main.js manages fixed updates, interpolation and menus. src/view.js draws the road, models, cameras and mirrors.
- Run `npm test` for dynamics and scoring checks including closed-loop full-course driving with each car. replay.test.js uses simulated inputs at 1.5× steering sensitivity, with no changes to pose or scoring state. Run `npm run smoke` with Chrome installed and Vite listening on localhost port 5173. This exercises menus, acceleration, view change, pause, assessment, restart and exam entry and refreshes the screenshots.

### Limitations before release

Original parametric bodywork with independent roof profiles, wheel arches, lighting and trim. Cabins share a right-hand-drive base with vehicle-specific vents, displays and materials. These are visual approximations, not scanned manufacturer assets. Simplified longitudinal forces and pitch, no independent wheel loads, transmission creep, suspension travel, damage, environmental reflections or separate obstacle contacts. Kerb impacts end a run. Mirrors use additional renders. No laptop frame-rate benchmark. The horn is bundled audio generated with Sound. Chrome checks the playback event. Road dimensions and test rules require local validation. A scripted pass establishes reachability, not real-world equivalence. 

## Driver visibility

![Creta reversing camera](reverse.jpg)

Every exam starts and restarts from the right-hand driver's seat. C toggles the camera afterwards. Hold **Z** to check the left windows, **X** for the right or **B** to look out through the rear windscreen. Drag anywhere outside the buttons to look around freely. Release to face forward.

Select **R** while stopped. The Creta and City switch the dashboard from route map to a mirrored live bumper camera. Its coloured guides follow the steering angle and estimated rear wheel tracks on level ground. The Grand i10 keeps the route map. All three have side mirrors and an interior rear-view mirror. Stop and press **F** to return to Drive.

Run `npm run cockpit` alongside the local server to check all exam starts, switching, restarts, reverse selection, mouse and keyboard look controls, braking and steering. Set TEST_URL to test a hosted deployment.

The daylight sky uses [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) from Poly Haven, licensed CC0. sky.webp is that panorama with the scene exposure already applied, which cut the download from 5.4 MB to 80 KB. Visual models are custom approximations. Parking guides don't detect obstacles or predict front bumper swing.

### Cabin calibration and controls

The right-hand driving position is aligned on the steering column. An asymmetric Panini projection brings the passenger mirror into the driver’s field of view without shifting the forward vanishing point. The two top views show the same feeds as the exterior mirrors, including the near side of the car. Press **M** to hide or restore the enlarged mirrors. Choose **Seat** while in the cockpit to pause and preview changes to seat height, forward travel and viewing angle. The browser stores these offsets separately for each model.

The starting eye points are estimates. Steering shapes, instrument graphics, control layouts and dashboard geometry are custom reconstructions informed by these references. They are not manufacturer CAD, calibrated optical measurements or reproductions of OEM software. Speed, gear, indicators, brake state and steering follow the simulated car. Tachometers estimate revs. Climate controls and secondary gauges are decorative.

| Cabin reference | Details |
| --- | --- |
| [2024 Hyundai Creta SX(O)](https://www.hyundai.com/content/dam/hyundai/in/en/data/brochure/cretabrochure04.pdf) | Joined instrument and navigation screens, digital twin dials, flat-bottom wheel |
| [2023 Honda City ZX CVT](https://www.hondacarindia.com/content/pdf/City-Brochure-Digital-12-June.pdf) | Twin-ring cluster, three-spoke wheel, tall vents, ivory and dark trim |
| [2017 Hyundai Grand i10 Sportz AT](https://www.cartrade.com/news/2017-hyundai-grand-i10-variants-explained-133616.html) | Sportz-family dashboard, round vents, central speedometer. Equipment varied between Sportz and Sportz (O). This simulator reserves the reversing feed for the City and Creta. |

The [Parking Practice driver view](https://parkingpractice.com/parallel-parking/) informed the low wheel framing and enlarged side views.

### Exam instructions and failure review

The text-only examiner follows all 30 simulator targets from entry through exit. Instructions update on gate completion and gear changes. They are original directions for this course. Practice mode retains its correction prompts.

After a failed attempt, expand **Why did I fail?** for the event, measured evidence and correction. **Watch top-view recap** opens the last 12 seconds, or the whole run if shorter. Scrub through the full run, slow playback or jump to the failure. The red ring marks the sampled point outside the track at a kerb crossing. Stop or replay with Space and return with Escape. Supported browsers can export the closing segment as a silent WebM, including a short hold on the final frame. Save before leaving the results or restarting. Poses are sampled locally at 30 Hz plus the exact failing physics tick, with no camera recording or remote storage.

![Kerb crossing review](recap.jpg)

Use npm run mirrors and npm run recap with the production preview at port 4173 or set TEST_URL. These Chrome checks capture multiple viewport sizes and exercise seat adjustment, failure, replay and WebM decoding. The tests in replay.test.js also verify that all examiner targets can be reached by each car.
