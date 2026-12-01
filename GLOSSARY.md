# GVC Shop App — Glossary

The shared vocabulary for the GVC Order Board / Vault app (Supabase project `time-invoice`, tables `gvc_*`).
Use these words, and only these words, in code, table/column names, UI labels and conversation.
If a new concept comes up, add it here before building it.

Drafted 2026-11-30 from the live database; decisions settled with Kyle the same night.
The **Changes to make** list at the bottom is what the code doesn't match yet.

---

## Jobs

**Job** — one piece of customer or shop work that Randy hands out (a truck build, a parts order, shop cleanup).
Table: `gvc_jobs`. Never call it an "order" or "work order".

**Job number** (`job_no`) — the shop's number for a job: `1086WT`, `2011G`, `2006PT`, `INV`. Digits + suffix.
`gvc_jobs.job_no` is filled in by the database from the job name (same rule as `jobNum()`), so renaming the job renumbers it.
Tables link to a job by its **job key** (`job_id`), never by number — numbers can get corrected, keys never change.
Tables that also store `job_no` are kept in step by triggers (`supabase/job-no.sql`).
- Write `1086WT`, never `1086_7W` or `1086_7 W` (that's Jesse's model file name, not the job number).
- The Prime Towing job is `2018G`, not `job-prime-towing`.

**Job key** — the app's internal row ID in `gvc_jobs.id` (`winch-1086-7w`, `gk5r5vk2`). Never shown to people; used for links.

**Job name** — the full name, number first ("1086WT - Avalanche Winch Tractor"). Punches keep a display copy, updated automatically when the job is renamed.

**Customer** — who the job is for (Avalanche, Mark's Hauling, Nordic, Kirby, Prime Towing).

**Stage** — where a job is. Three boards, in order:
- **Pipeline:** `design` (With Jesse) → `released` → `drawings` (Check drawings) → `dxfs` (Make DXFs)
- **Orders:** `prep` (Preparing order) → `quote` (Quote requested) → `prod` (In production) → `pickup` (Ready to pick up) → `arrived` (Arrived, to count) → `recv` (Received)
- **Shop floor:** `bending` → `fab` → `paint` → `assembly` (Assembly / install) → `done`

**Extra stage** (`alsoStages`) — a job in a second Shop floor column at the same time, e.g. Fabrication + Bending.
"Preparing order" is a real stage. The separate `column: prep` marker on some jobs was unused leftover data and was removed 2026-11-30.

**Archived** — job hidden from the board, kept for history.

**Work item** — a chunk of work on a job card ("Shoveling", added by Colton), with who/status. Not an assembly.

---

## Parts

**Part** — one fabricated piece with a part number (laser or saw cut, maybe bent). Two kinds:

**Catalog part** — a standard part for a product we build again and again (Ford picker deck). `gvc_parts`. Has stock counts (`stock_flat`, `stock_bent`), `qty_per_truck`, and a reorder method.

**Job part** — a part needed for one specific job. `gvc_job_parts`, keyed by `job_no` + `part_no`. Tracks cut/bent progress.

**Part number** (`part_no`) — the drawing number: `PRIME.CH.1`, `RA.1.5`, `220221`.
For catalog parts, the GVC renumber (`new_no`) becomes the part number once it's done; the old number is kept as **old part number** so old drawings and orders still match.

**Rev** — a part drawing's revision number. Every change is logged in **part revision history** (`gvc_part_revs`).

**Flat** — cut, not bent. **Bent** — after the press brake.

**Process** — `laser` or `saw`.

**Material / thickness** — what the part is cut from (`STEEL` 0.250, `14 GA #8 MIRROR STAINLESS`). Parts are grouped for cutting by material + thickness (a **sheet group**) — that is never written into `assembly`.

**Flat pattern / DXF** — the cut file. **Bend drawing** — the PDF sheet with flat + folded views.

**Reorder method** (`ordering`) — `Per truck` (order with each build) or `Min-max` (keep a minimum on the shelf).
**To order** (`to_order`) — only the quantity to order. Notes go in `notes`.

**Part status** — `No longer used`, `Unknown - identify before ordering`, or empty (active).

---

## Assemblies

**Assembly** — a named group of parts in a product, with a W-number: `W-20010 Sub frame`, `W-20070 Shovel rack`. `gvc_assemblies`, can have a parent (`parent_no`). Point at one with `asm_no`.

**Kit** — the set of parts and hardware Robin pulls and stages for an assembly or truck (`W-20011 Ford kit`, `W-20012 Dodge kit`).

---

## Buying

**Vendor** — a company we buy from: Russel Metals (one L), LSM (Lead Sheet Metal), Alloy Industries, Grandview, Fastenal, Greg's, Resource.
Use **vendor** everywhere — not supplier.

**RFQ** — request for quote sent to a vendor, numbered `RFQ-1005`. States: `open` → `ordered` or `closed`.
**PO** — purchase order, a confirmed buy. Ends at `received`.
Job orders live in `gvc_pos` (`kind` = `rfq` or `po`), one per job per vendor.
**Stock order** — Robin's orders for shop stock, not for a job (`gvc_porders`, the Stock orders tab in Purchasing). Empty so far because she hasn't started using it.

**Quote** — a vendor's priced reply. **Order ack** — the vendor's order confirmation. Line prices from both go in `gvc_prices`; per-part lines in `gvc_quote_parts`.

**Request** — a crew member asking for something to be bought (`gvc_requests`).

**Delivery / receiving** — material arriving. A **count** (`gvc_counts`) checks a delivery against what was ordered. **Partial** — only some of it arrived.

---

## Stock

**Hardware** — bought, numbered items built into the product: bolts, nuts, hinges, lights, hydraulic fittings (`gvc_hardware`).
**Consumable** — used up making it: wire, gas, abrasives, drill bits, safety gear (`gvc_consumables`).
**Structural stock** — full sticks of tube/angle/channel/flat bar (`gvc_structural_stock`).
**Offcut** (crop) — a leftover piece of a stick, with its length, kept for reuse.
**Inventory** — the overall count of all of the above. The `INV` job is where inventory work is logged.

Built into the truck → hardware. Used up making it → consumable. Cut into parts → stock.

---

## Quality and changes

**NCR** (non-conformance report) — something came out wrong: type, what happened, fix (e.g. "Scrap and remake"), open/closed. NCRs get their own list, linked to the job, and to a revision request when Jesse has to change the model.
**Revision request** — a change sent to Jesse (`gvc_revisions`): `kind` = `fix` or `improvement`; status `sent` → `checked` or `dropped`.

**Pre-paint assembly** (punch step `prepaint`) — putting the build together before paint.
**Pre-paint inspection** (punch step `ppinsp`) — the checklist walk-through on the 3D model (`gvc_inspections`). Two separate steps, already set up that way.
**Material prep** (punch step `prep`) — saw cutting, drilling, deburring, beveling. Not the same as the "Preparing order" stage.

---

## People and time

**Member** — someone with a login (`gvc_members`). **Role**: `admin` (Kyle), `parts` (Robin), `crew` (Colton, Aaron, …), `viewer` (look-only, e.g. Saad). Say **viewer**, not "observer".

**Punch** — a clock-in/out time record against a job and step (`gvc_punches`).
**Step** — the work step a punch belongs to (`prep`, `fab`, `prepaint`, `ppinsp`, …).
**Part task** — a logged operation on a job part: `cut`, `bevel_deburr` (`gvc_part_tasks`).
**To-do** — a reminder for Kyle (`gvc_todos`).
**Suggestion** — a change the app proposes to a job from an email or message (`gvc_suggestions`).
**Recap** — a summary of a recorded conversation (`gvc_recaps`).

**Randy** — hands out the jobs. **Jesse** (Jesse Dirksen) — engineer, SolidWorks; spelled Jesse, not Jessie. **Jesse at Russel** — a different person, the vendor contact. **Robin** — parts, ordering, staging, kits.

---

## Changes to make (decided 2026-11-30, corrected after reading the app code)

Done:
- [x] Removed the unused admin login `kdhinter85@hotmail.ca` from members.
- [x] Removed the unused `column: prep` marker from 4 jobs (nothing in the app read it).
- [ ] Invoice app tables: locked, then reopened the same night because kyle-invoice.vercel.app doesn't sign in yet. Lock again (`supabase/time-invoice-rls.sql`) once that app has a login.

Dropped after reading the code:
- ~~Delete `gvc_porders`~~ — it's Robin's Stock orders tracker, just not used yet. Keep.
- ~~Merge `prepaint` / `ppinsp`~~ — already two separate steps, as Kyle wants.
- ~~Remove the "prep" stage~~ — "Preparing order" is a real Orders stage; only the stray marker was removed.

Still to do, one per session, on a branch with a preview (every push to `main` ships a new APK to the crew):
1. ~~Job number on every table~~ — done Nov 30 differently than first planned: `gvc_jobs.job_no` is now a real field worked out from the name; links stay on the job key (they were already consistent); job_no copies and punch job names update themselves; 11 Prime Towing files fixed `job-prime-towing` → `2018G`. No app code change needed.
2. Move material/thickness out of `gvc_job_parts.assembly` into `material` + `thickness`.
3. NCRs into their own table (`gvc_ncrs`); `gvc_revisions.ncr` points at it. (`www/ncr.js`)
4. Job card reads RFQ/PO status from `gvc_pos` instead of its own `suppliers` copy. (This is the core of the Orders board — biggest change.)
5. Rename the job's `assemblies` to `workItems`, and supplier → vendor in code. (~250 places; low value — do it gradually as code is touched, use the glossary words for anything new.)
6. `gvc_parts.to_order` notes → a new `notes` column. Check the inventory spreadsheet sync doesn't refill it first.
7. When the renumber is finished: `new_no` → `part_no`, old number kept as `old_part_no`.
