<img width="2752" height="1536" alt="Gemini_Generated_Image_cotjgicotjgicotj" src="https://github.com/user-attachments/assets/daf1e745-3a95-4416-9603-6c81f4cbeb98" />
# Assembly Ops Hub

**Standardized TWI Work Instructions & Digital Shop-Floor Proof of Concept for Light EV Manufacturing**

**Live Demo:** https://https://assemblyopshub.goskip.app/<img width="1024" height="572" alt="4ef6ab13-3ff7-4978-a270-196864d44f80" src="https://github.com/user-attachments/assets/1aa476ac-26e3-4a65-ad35-f5df3eec8e73" />
<img width="2752" height="1536" alt="Gemini_Generated_Image_cotjgicotjgicotj" src="https://github.com/user-attachments/assets/2595af8a-dfd9-45d9-8272-687af0f47f8e" />
<img width="2752" height="1536" alt="Gemini_Generated_Image_cotjgicotjgicotj" src="https://github.com/user-attachments/assets/08ecf7c0-c64c-4ee3-a423-c06b9874a60a" />
  
**Demo Login:** `demo@assemblyops.local` | **Password:** `DemoUser2026!`

## 1. Operational Problem

In small to mid-scale discrete manufacturing (such as electric bicycle assembly), processes frequently rely on tribal knowledge. Without standardized visual documentation at the workstation, operators depend directly on team leads and supervisors for step-by-step guidance.

This creates three immediate bottlenecks:
* **Supervisor overload:** team leads act as walking manuals instead of managing line flow, bottlenecks, and quality.
* **Slow onboarding:** new technicians take longer to reach full productivity and consistency.
* **Process variability:** assembly quality depends on individual memory rather than a repeatable standard.

## 2. Delivery Approach: Two-Phase Scope

To avoid stalling on hardware budgets or IT approvals, the initiative was separated into a pragmatic operational delivery (Phase 1) and a broader digital proof of concept (Phase 2).

### Phase 1: TWI Work Instructions (Delivered in Operations)
Completed end-to-end assembly documentation for a full light EV model using the **TWI (Training Within Industry)** standard (numbered steps with explicit Key Points and Reasons).

<img width="1024" height="572" alt="image" src="https://github.com/user-attachments/assets/cac7a7d7-a20c-458a-95f0-75cec696c6b6" />
<img width="1024" height="837" alt="image" src="https://github.com/user-attachments/assets/ddc87b2a-d328-4fe5-8a7b-f6f4ceea4b2e" />

* **Pragmatic delivery trade-off:** while the platform supports video playback for tablet-based onboarding, deploying tablets to every workstation requires CAPEX, Wi-Fi maintenance, and high effort to keep videos updated whenever parts change. To deliver immediate value at zero hardware cost, the core deliverable was an automated **A4 printable PDF generator** (25 mm left binding margin, annotated step photos with arrows and markers, clickable figure references, repeatable table headers, and a formal sign-off block).
* **Result:** shifted assembly guidance from verbal supervisor dependency to a standardized, auditable shop-floor reference.

### Phase 2: Shop-Floor Management & Defect Tracking (Functional PoC)
Built as an interactive prototype to validate what the next stage of digital operations could look like once baseline standardization is in place:
* Assembly order tracking and workstation status overview.
* Structured defect logging with photo evidence and hourly cost tracking (SEK/h).
* Parts inventory visibility, model catalog, and scrap/quality reporting.
* Role-based access control and supervisor configuration settings.

## 3. Project Management Trade-offs & Lessons Learned

Phase 2 remained a functional proof of concept and was not rolled out to daily production. Evaluating why provides the most practical takeaway of this project:

* **Sponsorship before software:** the digital modules were built bottom-up before securing formal leadership sponsorship. For supervisors focused on daily output targets, an unrequested defect-tracking tool adds perceived friction rather than immediate relief.
* **Scope discipline:** building a multi-module factory app too early introduces unnecessary complexity. In a real rollout, the disciplined PM approach would be to validate the financial cost of rework with management first, run a two-week manual or lightweight pilot on a single workstation, and only then approve software development.

## 4. Target Success Metrics (KPIs for Full Rollout)

Rather than reporting unverified estimates from a pilot environment, a full production rollout of this system would be measured against four operational KPIs:
* **Operator ramp-up time:** days required for a new technician to assemble a unit independently within takt time.
* **Supervisor interruption rate:** reduction in routine assembly questions per shift.
* **First Pass Yield (FPY):** percentage of units passing final inspection without rework.
* **Documentation update lead time:** time required to update and distribute a revised work instruction after an engineering or supplier change.

## 5. Technical Overview (Supporting Architecture)

The application serves as a functional reference prototype using a lightweight, low-maintenance stack:
* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Shadcn UI, Recharts
* **Backend & Auth:** PocketBase (real-time database, role-based access, migrations, and server-side hooks)
* **Data Handling:** React Hook Form + Zod schema validation

### Running Locally
```bash
npm install
npm run dev
```
