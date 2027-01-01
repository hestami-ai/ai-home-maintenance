<script lang="ts">
	import { SvelteFlow, Background, Controls, MiniMap } from '@xyflow/svelte';
	import type { Edge, Node } from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import { enhance } from '$app/forms';
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231` (1); `REG-F-540`) — the page's data reloaded after a refused press of the
	// assurance stage or of the re-ask (`reloadAfterRefusal`, below).
	import { invalidateAll } from '$app/navigation';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { getContext, untrack } from 'svelte';
	import { toFlow } from '$lib/toFlow';
	import { THEME_CONTEXT, type ThemeContext } from '$lib/theme';
	import { RISK_DIMENSIONS, riskFieldName } from '$lib/authoring/riskProfile';
	import type { PageData } from './$types';

	interface PersonWorkProduct {
		readonly artifactId: string;
		readonly semanticVersion: number;
		readonly contentHash: string;
		readonly producingPwuId: string;
		readonly unreadable?: string;
	}

	interface PersonSupportingChoice extends PersonWorkProduct {
		readonly acceptedDelivery: boolean;
	}

	interface PersonEvidenceChoice {
		readonly evidenceId: string;
		readonly semanticVersion: number;
		readonly evidenceType: string;
		readonly producingPwuId: string;
		/** There where no one has admitted it: the sponsor's Decision does, if it considers it. */
		readonly admission?: object;
		readonly run?: { readonly command: string; readonly ended: string };
	}

	interface BaselineChoice {
		readonly id: string;
		readonly semanticVersion: number;
	}

	interface PersonWorkReview {
		readonly pwuId: string;
		readonly product: PersonWorkProduct & { readonly bytes: string };
	}

	interface PersonDeliveryReview extends PersonWorkReview {
		readonly availableEvidence: readonly PersonEvidenceChoice[];
		readonly selectedEvidence: readonly PersonEvidenceChoice[];
		readonly availableSupportingProducts: readonly PersonSupportingChoice[];
		readonly selectedSupportingProducts: readonly PersonSupportingChoice[];
		readonly releaseCandidates?: readonly BaselineChoice[];
		readonly confirmed?: BaselineChoice & { readonly eventId: string };
		/** What the sponsor had chosen and typed for their Decision, as they sent it. */
		readonly typed: { readonly decisionType: string; readonly rationale: string; readonly residualRisks: string };
	}

	let {
		data,
		form
	}: {
		data: PageData;
		form: {
			error?: string;
			proposed?: string;
			advanced?: string;
			sponsorStop?: { readonly pwuId: string; readonly decisionId: string };
			personDecision?: {
				readonly pwuId: string;
				readonly deliveryProducts?: readonly PersonWorkProduct[];
				readonly otherSupportingWorkProducts?: readonly PersonWorkProduct[];
				readonly supportingEvidence?: readonly PersonEvidenceChoice[];
			};
			personDeliveryReview?: PersonDeliveryReview;
			recordedPersonDecision?: { readonly pwuId: string; readonly decisionId: string };
			personSupportingWorkReview?: PersonWorkReview;
			acceptedWorkNotWritten?: string;
			supersededWorkNotNoticed?: string;
			// ⭐⭐ Package L17b1 — D74 to D76 — what one press of the assurance stage recorded, part by part.
			stage?: readonly { readonly part: string; readonly status: string; readonly artifactId?: string; readonly why?: string }[];
			// ⭐ Package L17b1 — the independent review's defect 7 — what went wrong with the step's tactic record, or the finding its take recorded.
			tacticRecordNote?: string;
			// ⭐ Package L17b1 — the lead's ruling (b) on the review's third re-check — why the executor's session could not be closed at the step's end.
			sessionCloseNote?: string;
		} | null;
	} = $props();
	const themeContext = getContext<ThemeContext>(THEME_CONTEXT);
	const colorTheme = themeContext.theme;
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231` (1); `REG-F-540`'s first remedy, for these two forms alone) — THE STAGE'S AND
	// THE RE-ASK'S FORMS RELOAD THE PAGE AFTER A REFUSAL: what the default `use:enhance` does (`update()`), and then, after a failure, `invalidateAll()`,
	// since the default reloads the page's data after a success alone. A press refused because its ask of the Historian was not counted once has recorded
	// its parts, so the page's offers move with it. ⭑ The reload is an invalidation, which keeps the answer shown (`form`); ~~the page's other forms stay as
	// `REG-F-540` says~~ ⭐ L17c-7 (design D79, amended 2026-12-25): so do the sponsor's three on a rejected round, and every form in the row of a person's
	// step (`reread`, below). The forms in other rows and on the other tabs stay as `REG-F-540` says.
	const reloadAfterRefusal: SubmitFunction = () => async ({ result, update }) => {
		await update();
		if (result.type === 'failure') await invalidateAll();
	};
	// ⭐ L17c-7 (design D79, amended 2026-12-25) — THE SPONSOR'S FORM IS NOT EMPTIED when its press was taken, as the default would empty it. It too reads the
	// record again after a refusal.
	const keepWhatWasTyped: SubmitFunction = () => async ({ result, update }) => {
		await update({ reset: false });
		if (result.type === 'failure') await invalidateAll();
	};
	const evidenceValue = ({ evidenceId, semanticVersion }: PersonEvidenceChoice) => JSON.stringify([evidenceId, semanticVersion]);
	const workValue = ({ artifactId, semanticVersion, contentHash }: PersonWorkProduct) => JSON.stringify([artifactId, semanticVersion, contentHash]);
	// ⭐ L17c-7 (design D79, amended 2026-12-25) — WHAT THE SPONSOR TICKS AND TYPES OF A DELIVERY IS THE PAGE'S, a draft for each delivery of a step from the
	// first time it is opened until the page is left. The form leaves the page while another tab, another act's answer or another delivery is shown, and then
	// shows its draft again; no answer writes over it. An answer fills it only where the page has none: in a page drawn from a press that no script sent.
	interface PersonDraft {
		evidence: string[];
		work: string[];
		decision: string;
		rationale: string;
		risks: string;
	}
	const drafts = new Map<string, PersonDraft>();
	function draftOf({ pwuId, product, selectedEvidence, selectedSupportingProducts, typed }: PersonDeliveryReview): PersonDraft {
		const key = JSON.stringify([pwuId, workValue(product)]);
		const held = drafts.get(key);
		if (held) return held;
		const draft: PersonDraft = $state({
			evidence: selectedEvidence.map(evidenceValue), work: selectedSupportingProducts.map(workValue),
			decision: typed.decisionType, rationale: typed.rationale, risks: typed.residualRisks
		});
		drafts.set(key, draft);
		return draft;
	}
	// Derive the graph from `data` and sync it into the bindable node/edge state (so it tracks server updates and
	// doesn't just capture the initial prop value).
	const flow = $derived(toFlow(data.graph));
	let nodes = $state<Node[]>([]);
	let edges = $state<Edge[]>([]);
	$effect(() => {
		nodes = flow.nodes;
		edges = flow.edges;
	});
	let tab = $state<
		'graph' | 'overview' | 'execution' | 'assurance' | 'decisions' | 'baselines' | 'traceability'
	>(untrack(() => (form?.sponsorStop || form?.personDecision || form?.personDeliveryReview || form?.personSupportingWorkReview || form?.recordedPersonDecision
		? 'overview' : 'graph')));
	const tabs = [
		'graph',
		'overview',
		'execution',
		'assurance',
		'decisions',
		'baselines',
		'traceability'
	] as const;

	// Execution plane (JAN-EXECPLAN DWP-02): group the undertaking-scoped Execution Plans by the PWU Instance they
	// perform, and title each group from the PWU list. The plans are already scoped + shaped server-side (F-6 fix).
	const pwuTitleById = $derived(new Map(data.pwuList.map((p) => [p.id, p.title])));
	const pwuStateById = $derived(new Map(data.pwuList.map((p) => [p.id, p.workLifecycleState])));
	const plansByPwu = $derived.by(() => {
		const groups = new Map<string, typeof data.plans>();
		for (const pl of data.plans) {
			const g = groups.get(pl.workUnitId) ?? [];
			g.push(pl);
			groups.set(pl.workUnitId, g);
		}
		return [...groups.entries()].map(([pwuId, plans]) => ({
			pwuId,
			title: pwuTitleById.get(pwuId) ?? pwuId,
			plans
		}));
	});
	// DWP-03: the step affordance → form-action + label. Keyed to the read-model's advanceCommands (the FOUR
	// command-backed transitions ONLY — never the wider stepState machine topology, F-11). A stepState with no
	// command-backed transition yields no entry here and renders no button.
	const STEP_ACTION = {
		start: 'startStep',
		complete: 'completeStep',
		fail: 'failStep',
		retry: 'retryStep'
	} as const;
	const STEP_LABEL = { start: 'Start', complete: 'Complete', fail: 'Fail', retry: 'Retry' } as const;
	// DWP-03 (+ DR-004 DWP-04): the CONTROL action (skip/cancel/wait/resolve) → form-action + label. Keyed to the
	// read-model's controlCommands (the command-backed allowlist — never the wider machine topology). Plan-level gating
	// (skip and resolve need an ACTIVE plan; cancel is cleanup and wait suspends already-running work) is applied in the
	// template.
	const STEP_CONTROL_ACTION = {
		skip: 'skipStep',
		cancel: 'cancelStep',
		wait: 'enterWaitStep',
		resolve: 'resolveWaitStep'
	} as const;
	const STEP_CONTROL_LABEL = {
		skip: 'Skip',
		cancel: 'Cancel',
		wait: 'Wait',
		resolve: 'Resume'
	} as const;
	// DR-004 DWP-06: in-edge disposition → tone for the transitions panel. Reuses the step-state tone vocabulary, but
	// SATISFIED deliberately maps to 'active' (a LIVE edge), NOT 'positive' — the success green in this app is reserved
	// for QUALIFIED success (execution SUCCEEDED *and* assurance SATISFIED, see toFlow.ts). An edge being taken is a
	// pure execution fact, so painting it green would read as assurance and violate INV-5.
	// UNRESOLVED (JAN-EXECREM WP-10) needs its OWN case rather than the `muted` fallback. Muted is the tone for a
	// NEUTRALIZED edge — an arm the branch decided against — and an unresolved edge is the opposite kind of fact: the
	// branch settled without recording ANY arm, so the edge is neither taken nor excluded. Letting it fall through
	// would make the display state, in the only vocabulary the reader has, something that is not true.
	const dispositionTone = (d: string): string =>
		d === 'SATISFIED' ? 'active' : d === 'PENDING' ? 'pending' : d === 'UNRESOLVED' ? 'warn' : 'muted';
	// DWP-05: attempt-state → tone for the per-step attempt-history rows.
	const attemptTone = (state: string): string =>
		state === 'SUCCEEDED'
			? 'positive'
			: state === 'FAILED'
				? 'negative'
				: state === 'RUNNING'
					? 'active'
					: 'muted';
	// DWP-04: which instances a hand-off advisory flags (display-only highlight; the advisory gates nothing).
	const advisoryConsumerIds = $derived(new Set(data.sequence.advisories.map((a) => a.consumerInstanceId)));
</script>

{#snippet personWorkPin(product: PersonWorkProduct, pwuId: string)}
	<input type="hidden" name="pwuId" value={pwuId} />
	<input type="hidden" name="artifactId" value={product.artifactId} />
	<input type="hidden" name="semanticVersion" value={product.semanticVersion} />
	<input type="hidden" name="contentHash" value={product.contentHash} />
{/snippet}

{#snippet evidenceRun({ run }: PersonEvidenceChoice)}
	{#if run}<code>{run.command}</code> {run.ended}{:else}This record states no command.{/if}
{/snippet}

{#snippet admissionOf({ admission }: PersonEvidenceChoice)}
	{admission ? 'Not admitted yet: your Decision admits it if it considers it.' : 'Admitted.'}
{/snippet}

<!-- ⭐ L17c-7 (design D79, amended 2026-12-25) — ONE FORM FOR THE WHOLE JUDGMENT OF A DELIVERY: each button takes what is ticked and typed when it is
     pressed, so the Decision considers what its reader sees ticked. The first button is the one the Enter key presses: it only reads. -->
{#snippet personDeliveryForm(review: PersonDeliveryReview)}
	{@const draft = draftOf(review)}
	{@const selectedCount = review.selectedEvidence.length + review.selectedSupportingProducts.length}
	{#key review.product.artifactId}
		<form method="POST" action="?/reviewPersonDelivery" use:enhance={keepWhatWasTyped} data-testid="person-delivery-form">
			{@render personWorkPin(review.product, review.pwuId)}
			{#if review.availableEvidence.length > 0}
				<fieldset>
					<legend>Command evidence behind the accepted deliveries of this step’s inputs</legend>
					<ul>
						{#each review.availableEvidence as evidence (evidence.evidenceId)}
							<li>
								<label>
									<input type="checkbox" name="supportingEvidence" value={evidenceValue(evidence)} bind:group={draft.evidence} />
									{pwuTitleById.get(evidence.producingPwuId) ?? evidence.producingPwuId}
									{evidence.evidenceType.toLowerCase().replaceAll('_', ' ')}
									<code>{evidence.evidenceId}</code> (version {evidence.semanticVersion})
									{@render evidenceRun(evidence)}
									{@render admissionOf(evidence)}
								</label>
							</li>
						{/each}
					</ul>
				</fieldset>
			{/if}
			{#if review.availableSupportingProducts.length > 0}
				<fieldset>
					<legend>Other supporting work products</legend>
					<ul>
						{#each review.availableSupportingProducts as product (product.artifactId)}
							<li>
								<label>
									<!-- Work that cannot be chosen is not sent, so it is not shown ticked, though it may have been ticked before its text was lost. -->
									{#if product.unreadable}<input type="checkbox" disabled />{:else}
										<input type="checkbox" name="supportingWorkProduct" value={workValue(product)} bind:group={draft.work} />{/if}
									{pwuTitleById.get(product.producingPwuId) ?? product.producingPwuId}
									<code>{product.artifactId}</code> (version {product.semanticVersion})
									<code>{product.contentHash}</code>
									{#if product.acceptedDelivery}Accepted delivery of this step’s inputs{:else}Other recorded work, not an accepted delivery of this
										step’s inputs; its unit is {pwuStateById.get(product.producingPwuId)}{/if}
									{#if product.unreadable}<span class="hint">It cannot be chosen. {product.unreadable}</span>{/if}
								</label>
							</li>
						{/each}
					</ul>
				</fieldset>
			{/if}
			{#if review.availableEvidence.length > 0 || review.availableSupportingProducts.length > 0}
				<button class="mini" type="submit" formnovalidate>Check selected materials</button>
				{#if selectedCount > 0}
					<p class="hint" role="status">{selectedCount} selected for this delivery when last checked against the record.</p>
				{/if}
			{/if}
			{#if review.releaseCandidates}
				<h5>Release candidate</h5>
				{#if review.releaseCandidates.length === 0}
					<button class="mini" type="submit" formaction="?/createPersonReleaseCandidate" formnovalidate>Create release candidate</button>
				{:else}
					<ul>
						{#each review.releaseCandidates as candidate (candidate.id)}
							<li>
								<code>{candidate.id}</code> · version {candidate.semanticVersion}
								<button class="mini" type="submit" formaction="?/confirmPersonReleaseCandidate" formnovalidate name="baselineCandidate"
									value={JSON.stringify([candidate.id, candidate.semanticVersion])}>Confirm candidate</button>
							</li>
						{/each}
					</ul>
				{/if}
				{#if review.confirmed}
					<p role="status" data-testid="confirmed-release-candidate">
						Confirmed <code>{review.confirmed.id}</code> · version {review.confirmed.semanticVersion}
					</p>
				{/if}
				<!-- The words can be written before a candidate is confirmed, and outlast that confirmation: another delivery's may have been confirmed since. -->
				<div data-testid="record-person-decision">
					{#if review.confirmed}<input type="hidden" name="confirmationEventId" value={review.confirmed.eventId} />{/if}
					<label>
						Decision
						<select name="decisionType" required bind:value={draft.decision}>
							<option value="">Choose a decision</option>
							<option value="APPROVAL">Accept</option>
							<option value="REJECTION">Reject</option>
						</select>
					</label>
					<label>Rationale <textarea name="rationale" required rows="3" bind:value={draft.rationale}></textarea></label>
					<label>Residual risks <textarea name="residualRisks" required rows="3" bind:value={draft.risks}></textarea></label>
					<p class="hint">At Baseline Acceptance the sign-off’s reviewers are shown your residual risks, not your rationale.</p>
					{#if review.confirmed}
						<button class="mini" type="submit" formaction="?/recordPersonDecision">Record your decision</button>
					{:else}
						<p class="hint">To record this decision, confirm a release candidate of this delivery.</p>
					{/if}
				</div>
			{/if}
		</form>
	{/key}
{/snippet}

{#snippet personWorkProducts(products: readonly PersonWorkProduct[], reviewPwuId?: string,
	reviewAction: 'reviewPersonDelivery' | 'reviewPersonSupportingWork' = 'reviewPersonDelivery')}
	<ul>
		{#each products as product (product.artifactId)}
			<li>
				{pwuTitleById.get(product.producingPwuId) ?? product.producingPwuId}
				<dl>
					<dt>Work product</dt><dd><code>{product.artifactId}</code></dd>
					<dt>Version</dt><dd>{product.semanticVersion}</dd>
					<dt>Content hash</dt><dd><code>{product.contentHash}</code></dd>
					<dt>Its unit is</dt><dd>{pwuStateById.get(product.producingPwuId)}</dd>
				</dl>
				{#if product.unreadable}
					<p class="hint">It cannot be reviewed. {product.unreadable}</p>
				{:else if reviewPwuId !== undefined}
					<form method="POST" action={`?/${reviewAction}`} use:enhance={reloadAfterRefusal}>
						{@render personWorkPin(product, reviewPwuId)}
						<button class="mini" type="submit">Review work product</button>
					</form>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<svelte:head><title>{data.undertaking.name} — Workbench</title></svelte:head>

<!-- The workbench owns its own scrolling. `+layout.svelte` clips this route (`.content.full`) on the strength
     of a comment promising full-bleed surfaces manage it themselves; until DR-002 W-1 this page did not, and
     every tab but `graph` was unreachable below the fold. -->
<div class="workbench">
	<nav class="crumbs"
		><a href="/undertakings">Undertaking Portfolio</a> › <span>{data.undertaking.name}</span></nav
	>

	<header class="uhead">
		<div>
			<h1>{data.undertaking.name}</h1>
			<p class="binding">
				Instantiated from <strong>{data.undertaking.pwaName} v{data.undertaking.pwaVersion}</strong> ·
				status <span class="pill">{data.undertaking.status}</span>
			</p>
			<p class="obj">
				{data.undertaking.objective}
				<span class="product">→ {data.undertaking.intendedOutputProduct}</span>
			</p>
		</div>
	</header>

	<div class="tabs">
		{#each tabs as t (t)}
			<button class:sel={tab === t} onclick={() => (tab = t)}>{t}</button>
		{/each}
	</div>

	{#if tab === 'graph'}
		<p class="legend">
			Live Professional Work Graph — a <em>projection</em> (View) of the Undertaking's PWU Instances; the
			engine never renders. <b class="g">Green</b> = execution SUCCEEDED <em>and</em> assurance SATISFIED
			(no green without assurance). <b class="a">Amber</b> = succeeded but not yet assured.
			<b class="i">Indigo border</b> = baselined.
		</p>
		{#if flow.openResiduals.length}
			<p class="residual">⚠ Open residual: {flow.openResiduals.join('; ')}</p>
		{/if}
		<div class="flow">
			<SvelteFlow bind:nodes bind:edges colorMode={$colorTheme} fitView>
				<Background />
				<Controls />
				<MiniMap />
			</SvelteFlow>
		</div>
	{:else if tab === 'overview'}
		<div class="panel">
			<h2>Professional Work Graph — lifecycle rollup</h2>
			<div class="rollup">
				{#each Object.entries(data.rollup) as [state, n] (state)}
					<div class="chip"><span class="num">{n}</span> {state}</div>
				{/each}
			</div>
			{#if data.pwuTypeOptions.length}
				<div class="instwrap">
					<h3>Instantiate a PWU</h3>
					<p class="hint">
						Select a PWU Type from the bound PWA to instantiate it as a PWU Instance in this Undertaking
						(the instance realizes that type — CON-009 ownership).
					</p>
					<form method="POST" action="?/proposePwu" use:enhance class="instform">
						<select name="pwuTypeId" aria-label="Select a PWU Type" required>
							<option value="" disabled selected>Select a PWU Type…</option>
							{#each data.pwuTypeOptions as o (o.id)}<option value={o.id}>{o.name}</option>{/each}
						</select>
						<input name="title" placeholder="Instance title (optional)" />
						<!-- DR-002 W-4. Nothing preselected, for the reason recorded in `$lib/authoring/riskProfile`:
						     a default is the fabricated constant with a different literal. -->
						<fieldset class="risk">
							<legend>Risk judgement for this PWU</legend>
							{#each RISK_DIMENSIONS as d (d.field)}
								<label>
									<span>{d.label}</span>
									<select name={riskFieldName(d.field)} aria-label={d.label} required>
										<option value="" disabled selected>—</option>
										{#each d.levels as level (level)}
											<option value={level}>{level}</option>
										{/each}
									</select>
								</label>
							{/each}
						</fieldset>
						<button class="primary" type="submit">Instantiate PWU</button>
					</form>
				</div>
			{/if}
			{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}
			<!-- ⭐⭐ `JAN-EXEC` Phase 7, package L15 — D69 (`REG-D-159`): Mark Satisfied wrote no file for the unit's accepted work; the
				 acceptance stands, and the page says so. -->
			{#if form?.acceptedWorkNotWritten}<p class="err" role="alert" data-testid="accepted-work-not-written">{form.acceptedWorkNotWritten}</p>{/if}
			<!-- ⭐⭐ `JAN-EXEC` Phase 7, package L17a — D72 (`REG-D-166` (1)), the lead's option (D): the work was sent back, and a superseded
				 unit's accepted-work file could not be given its notice; the act stands, and the page says so, file by file. -->
			{#if form?.supersededWorkNotNoticed}<p class="err" role="alert" data-testid="superseded-work-not-noticed">{form.supersededWorkNotNoticed}</p>{/if}
			<!-- ⭐ Package L17b1 — the independent review's defect 7: a tactic record not taken, a notice not written, or a record never written, said. -->
			{#if form?.tacticRecordNote}<p class="err" role="alert" data-testid="tactic-record-note">The tactic record: {form.tacticRecordNote}</p>{/if}
			<!-- ⭐ Package L17b1 — the lead's ruling (b) on the review's third re-check: the executor's session could not be closed at the step's end; the step's
				 outcome stands, and the page says so. -->
			{#if form?.sessionCloseNote}<p class="err" role="alert" data-testid="session-close-note">{form.sessionCloseNote}</p>{/if}
			<!-- ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — D74 to D76 (`REG-D-166` (3)): what one press of the assurance stage recorded, part by part, and why a
				 part did not run or failed. -->
			{#if form?.stage}<p class="hint" role="status" data-testid="assurance-stage-outcome">The assurance stage: {form.stage.map((s) => `${s.part} ${s.status}${s.why ? ` (${s.why})` : ''}`).join('; ')}.</p>{/if}
			<h3>PWU Instances → PWU Types</h3>
			<p class="hint">
				Each PWU Instance realizes a PWU Type defined by the PWA (or is a declared local extension), and
				carries its own four-axis state. Drive its lifecycle with the actions column — a PWU only turns
				green (SATISFIED) once its assurance is SATISFIED (no green without assurance / INV-5).
			</p>
			<div class="tablewrap">
				<table>
					<thead>
						<tr>
							<th>PWU Instance</th>
							<th>Work state</th>
							<th>Execution</th>
							<th>Assurance</th>
							<th>PWU Type (definition)</th>
							<th>Lifecycle actions</th>
						</tr>
					</thead>
					<tbody>
						{#each data.pwuList as p (p.id)}
							<!-- ⭐ L17c-7 (D79, amended 2026-12-25) — an act on a person's step can be recorded and still be answered as a refusal, or be refused because
							     of what was done in another window: the page then shows what is open now. Every form of the row takes this. -->
							{@const reread = p.personStep ? reloadAfterRefusal : undefined}
							<!-- ⭐ JAN-EXEC Phase 7 completion programme, REG-D-112 (E3's review, finding 5): the row names its unit's ID. A
							     unit's title is its type's name, so a type more than one parent permits gives its title to a unit under
							     each: the Phase 7 lane finds a row by this id, never by the title it shows (`unitRowById`). -->
							<tr data-pwu-id={p.id} data-way-back-kind={data.wayBackKindByPwu[p.id]}>
								<td>{p.title}</td>
								<td><span class="tag">{p.workLifecycleState}</span></td>
								<td>{p.executionState || '—'}</td>
								<td>{p.assuranceState}</td>
								<td>
									{#if p.typePwaId}<a href={`/pwa/${p.typePwaId}`}>{p.typeName} ↗</a
										>{:else}{p.typeName}{/if}
								</td>
								<td>
									<div class="acts">
										{#if form?.recordedPersonDecision?.pwuId === p.id}
											<p role="status">Decision recorded <code>{form.recordedPersonDecision.decisionId}</code></p>
										{/if}
										{#if p.workLifecycleState === 'PROPOSED' && p.start?.offered}
											{@const review = form?.personDeliveryReview ?? form?.personSupportingWorkReview}
											{#if data.sponsorCanReviewPersonStep && review?.pwuId === p.id}
												<div class="person-delivery" data-testid="person-delivery-review">
													<h4>{form?.personSupportingWorkReview ? 'Supporting work product' : 'Delivery work product'}</h4>
													{@render personWorkProducts([review.product])}
													<pre class="person-delivery-content"><code>{review.product.bytes}</code></pre>
													{#if form?.personDeliveryReview}{@render personDeliveryForm(form.personDeliveryReview)}{/if}
												</div>
											{/if}
											{#if form?.personDecision?.pwuId === p.id}
												{@const products = data.sponsorCanReviewPersonStep ? form.personDecision.deliveryProducts : undefined}
												<div class="person-delivery" data-testid="person-delivery">
													{#if products === undefined}
														<p class="hint" role="status">This work unit needs a sponsor decision.</p>
													{:else}
														<h4>Delivery work products</h4>
														{#if products.length === 0}
															<p class="hint" role="status">No accepted delivery work products are available for this step.</p>
														{:else}
															{@render personWorkProducts(products, p.id)}
														{/if}
														{#if form.personDecision.otherSupportingWorkProducts?.length}
															<h4>Other recorded work products</h4>
															{@render personWorkProducts(form.personDecision.otherSupportingWorkProducts, p.id, 'reviewPersonSupportingWork')}
														{/if}
														{#if form.personDecision.supportingEvidence}
															<h4>Command evidence</h4>
															{#if form.personDecision.supportingEvidence.length === 0}
																<p class="hint">No command evidence that a Decision may consider is linked to these delivery products.</p>
															{:else}
																<ul>
																	{#each form.personDecision.supportingEvidence as evidence (evidence.evidenceId)}
																		<li>
																			{pwuTitleById.get(evidence.producingPwuId) ?? evidence.producingPwuId}
																			<dl>
																				<dt>Evidence</dt><dd><code>{evidence.evidenceId}</code></dd>
																				<dt>Type</dt><dd>{evidence.evidenceType.toLowerCase().replaceAll('_', ' ')}</dd>
																				<dt>Version</dt><dd>{evidence.semanticVersion}</dd>
																				<dt>Command</dt><dd>{@render evidenceRun(evidence)}</dd>
																				<dt>Admission</dt><dd>{@render admissionOf(evidence)}</dd>
																			</dl>
																		</li>
																	{/each}
																</ul>
															{/if}
														{/if}
													{/if}
												</div>
											{/if}
											<!-- ⭐ JAN-EXEC Phase 7, package M (REG-D-135 (2); design D3; SPEC-001 :3244) — OFFERED ONLY WHERE THE ENGINE
											     WOULD ADMIT IT: every unit this one waits for accepted~~, nothing it requires unproduced~~ (⛔ struck
											     2026-10-26, package O, D21: an input no unit produces is expected from outside, and withholds nothing). The
											     load reads the same rule the engine's refusal reads (`startOfferOf`, `startReadiness`). ⛔ It was offered on
											     every PROPOSED row, so run-12's root could be started before the children whose work it was to reconcile
											     (REG-F-578). -->
											<form method="POST" action="?/beginExecute" use:enhance={reread}>
												<input type="hidden" name="pwuId" value={p.id} />
												<button class="mini" type="submit">Begin &amp; Execute</button>
											</form>
											<!-- ⭐⭐ Package O (D21; REG-F-582) — WHAT IT EXPECTS FROM OUTSIDE THIS UNDERTAKING, beside the offer it does not
											     withhold: the inputs no unit of the Undertaking produces (`startOfferOf`, `expectedFromOutside`). -->
											{#if p.start?.outside}<span class="hint" data-testid="start-outside">It {p.start.outside}.</span>{/if}
										{:else if p.workLifecycleState === 'PROPOSED'}
											<!-- ⭐ Package M (D3, D4, D5) — WITHHELD, AND WHY: the units it waits for, a producer abandoned, a loop~~, an input
											     nothing produces~~ (⛔ D21, package O: an outside input is no reason, and is shown apart, below).
											     `data-withheld` names each kind for the Phase 7 lane, which reads a loop's (D5). -->
											<span
												class="hint"
												data-testid="start-withheld"
												data-withheld={p.start?.kinds.join(' ') ?? ''}
												>Not startable yet: {p.start?.reason ?? 'the engine would refuse its start'}.</span
											>
											<!-- ⭐ Package O (D21) — and what it expects from outside, apart from the reason it is withheld. -->
											{#if p.start?.outside}<span class="hint" data-testid="start-outside">It {p.start.outside}.</span>{/if}
										{:else if p.workLifecycleState === 'EXECUTING' && data.recoveryByPwu[p.id]}
											<!-- ⭐ JAN-EXEC P7-6R R-1d (RD2, RD3; REG-D-104 (1); REG-D-105 (3)) — A UNIT WAITING FOR A PERSON.
											     ~~Its review refused it~~ Its completion was refused (P76F-D D1: by its review, by a floor policy other
											     than the review beside a review that passed it, or by the engine with every floor satisfied), and the
											     record says so; what is offered follows what the refusal was:
											     re-run the review only after a review that did NOT conclude, re-run the work after any refusal save
											     one only a different reviewer can fix (P76F-A A4: a substituted model, a reviewer not independent
											     of the producer — then neither re-run, and the row says why), and abandon always.
											     The sign-off acts are not offered here — each is refused while the unit is not SUCCEEDED — and
											     neither is anything that runs nothing (REG-F-466). Each choice is the person's Decision, so it
											     asks for their rationale. -->
											{@const r = data.recoveryByPwu[p.id]}
											<div class="recovery" data-testid="recovery">
												<span class="hint" data-testid="recovery-refusal"
													>Waiting for your choice — this unit's completion was refused: {r.refusal}. Re-runs so
													far: {r.reruns}.</span
												>
												{#if r.rerunsWithheld}
													<span class="hint" data-testid="recovery-reruns-withheld"
														>Neither re-run is offered: {r.rerunsWithheld}</span
													>
												{/if}
												{#if r.offers.rerunReview}
													<form method="POST" action="?/rerunReview" use:enhance={reread} class="findingform">
														<input type="hidden" name="pwuId" value={p.id} />
														<input
															name="rationale"
															placeholder="Why re-run the review?"
															required
															data-testid="rerun-review-rationale"
														/>
														<button class="mini" type="submit" data-testid="rerun-review"
															>Re-run the review</button
														>
													</form>
												{/if}
												{#if r.offers.rerunWork}
													<form method="POST" action="?/rerunWork" use:enhance={reread} class="findingform">
														<input type="hidden" name="pwuId" value={p.id} />
														<input
															name="rationale"
															placeholder="Why re-run the work?"
															required
															data-testid="rerun-work-rationale"
														/>
														<button class="mini" type="submit" data-testid="rerun-work"
															>Re-run the work</button
														>
														{#if r.findings === 0}
															<span class="hint" data-testid="rerun-work-no-findings"
																>The review gave no findings to carry.</span
															>
														{/if}
													</form>
												{/if}
											</div>
										{:else if p.workLifecycleState === 'EXECUTING'}
											{#if !p.requiresSponsorSignoff || data.sponsorApprovalByPwu?.[p.id]}
												<!-- ⭐ L17c-7 (D79, amended 2026-12-25) — not where its reviews could not be asked: the page says why in its place. -->
												{#if data.reviewHoldByPwu[p.id]}
													<span class="hint" data-testid="review-hold">{data.reviewHoldByPwu[p.id]}</span>
												{:else}
													<form method="POST" action="?/recordAssurance" use:enhance={reread}>
														<input type="hidden" name="pwuId" value={p.id} />
														<button class="mini" type="submit">Record Assurance</button>
													</form>
												{/if}
											{:else if data.signoffHoldByPwu?.[p.id]}
												<!-- ⭐ L17c-7 (D79, amended 2026-12-31) — approved, and yet it cannot be signed off now: why, in the place of its acts, here and under assurance. -->
												<span class="hint" data-testid="signoff-hold">{data.signoffHoldByPwu[p.id]}</span>
											{/if}
											<!-- ⚠ THE ADVERSE ARM SITS BESIDE THE SIGN-OFF, NOT BEHIND IT (S-1b / B-2). Until now this
											     surface could sign work off and could not fault it — `RecordAssuranceObservation` was
											     dispatched ZERO times in the whole app — which is why RejectPwu was unreachable. The two
											     assurance outcomes are siblings because they are the same kind of act: a professional
											     judgement about the work. The operator supplies the STATEMENT; §10.3's Gate C supplies
											     the disposition, by refusing every other one while the finding is open. -->
											{#if !p.requiresSponsorSignoff}
												<form method="POST" action="?/recordBlockingFinding" use:enhance={reread} class="findingform">
													<input type="hidden" name="pwuId" value={p.id} />
													<input
														name="statement"
														placeholder="What is wrong?"
														required
														data-testid="finding-statement"
													/>
													<button class="mini" type="submit" data-testid="record-finding"
														>Record Blocking Finding</button
													>
												</form>
											{/if}
											{#if !p.requiresSponsorSignoff}
												<form method="POST" action="?/markSatisfied" use:enhance={reread}>
													<input type="hidden" name="pwuId" value={p.id} />
													<button class="mini" type="submit">Mark Satisfied</button>
												</form>
											{/if}
										{:else if p.workLifecycleState === 'UNDER_ASSURANCE'}
											{#if !p.requiresSponsorSignoff || (data.sponsorApprovalByPwu?.[p.id] && p.assuranceState === 'SATISFIED')}
												<form method="POST" action="?/markSatisfied" use:enhance={reread}>
													<input type="hidden" name="pwuId" value={p.id} />
													<button class="mini primary" type="submit">Mark Satisfied</button>
												</form>
											{/if}
											<!-- ⭐⭐ E12F F3 (REG-D-112 (a)) — A UNIT LEFT UNDER ASSESSMENT BY A DECLARED REVIEW THAT DID NOT CONCLUDE.
											     Offered ONLY the re-run of the declared reviews whose latest verdict is INCONCLUSIVE (the server's own
											     reading, `declaredRerunOffer`): one that concluded is never re-reviewed, a REJECTED least of all
											     (REG-D-105 (3)). The choice is the person's Decision, so it asks for their rationale.
											     ⭐ L17c-7 (D79, amended 2026-12-24) — on Baseline Acceptance it is the sponsor's, as its sign-off is. -->
											{#if (!p.requiresSponsorSignoff || data.sponsorApprovalByPwu?.[p.id]) && data.declaredRerunByPwu[p.id]}
												<form method="POST" action="?/rerunDeclaredReviews" use:enhance={reread}
													class="findingform">
													<span class="hint" data-testid="rerun-declared-policies"
														>Declared reviews that did not conclude: {data.declaredRerunByPwu[p.id].policies.join(', ')}.</span
													>
													<input type="hidden" name="pwuId" value={p.id} />
													<input
														name="rationale"
														placeholder="Why re-run them?"
														required
														data-testid="rerun-declared-rationale"
													/>
													<button class="mini" type="submit" data-testid="rerun-declared-reviews"
														>Re-run the declared reviews</button
													>
												</form>
											{:else if data.signoffHoldByPwu?.[p.id]}
												<span class="hint" data-testid="signoff-hold">{data.signoffHoldByPwu[p.id]}</span>
											{:else if data.reviewHoldByPwu[p.id]}
												<span class="hint" data-testid="review-hold">{data.reviewHoldByPwu[p.id]}</span>
											{/if}
											<!-- ⭐⭐ JAN-EXEC Phase 7, package L16 — D71 (REG-D-163 (2); REG-F-640) — A UNIT ITS DECLARED REVIEWS REJECTED AT ITS
											     SIGN-OFF. Offered ONLY in that state, as the server reads it (`rejectedRerunOffer`): its work re-run, in place, with each
											     rejecting verdict's failed criteria — canon's one way back, whose guard the kernel enforces. The choice is the
											     person's Decision, so it asks for their rationale. -->
											{#if data.rejectedRerunByPwu[p.id] && !data.sponsorEscalationByPwu?.[p.id]}
												<form method="POST" action="?/rerunRejectedWork" use:enhance={reread} class="findingform">
													<span class="hint" data-testid="rerun-rejected-work-policies"
														>Rejected by its declared reviews: {data.rejectedRerunByPwu[p.id].policies.join(', ')}; findings a re-run
														carries: {data.rejectedRerunByPwu[p.id].findings}.</span
													>
													<input type="hidden" name="pwuId" value={p.id} />
													<input
														name="rationale"
														placeholder="Why re-run the work?"
														required
														data-testid="rerun-rejected-work-rationale"
													/>
													<button class="mini" type="submit" data-testid="rerun-rejected-work"
														>Re-run the work with the reviews’ findings</button
													>
												</form>
											{/if}
											<!-- ⭐⭐ JAN-EXEC Phase 7, package L17a — D72 (REG-D-166 (1); REG-F-643) — SEND THE WORK BACK TO AN EARLIER UNIT, BY
											     REPLACEMENT. Offered ONLY on a unit its declared reviews rejected at its sign-off whose work used other units' work, as
											     the server reads it (`sendBackOffer`): the person chooses the unit among those, and that unit and every started unit its
											     work reached are replaced by new units of their types, each old one superseded. The choice is the person's Decision, so
											     it asks for their rationale. -->
											{#if data.sendBackByPwu[p.id] && !data.sponsorEscalationByPwu?.[p.id]}
												<form method="POST" action="?/sendWorkBack" use:enhance={reread} class="findingform">
													<input type="hidden" name="pwuId" value={p.id} />
													<label class="hint" for={`send-work-back-target-${p.id}`}>Send the work back to</label>
													<select
														id={`send-work-back-target-${p.id}`}
														name="targetId"
														required
														data-testid="send-work-back-target"
													>
														{#each data.sendBackByPwu[p.id].candidates as c (c.id)}
															<option value={c.id}>{c.title}</option>
														{/each}
													</select>
													<input
														name="rationale"
														placeholder="Why send the work back?"
														required
														data-testid="send-work-back-rationale"
													/>
													<button class="mini" type="submit" data-testid="send-work-back">Send the work back</button>
												</form>
											{/if}
											<!-- ⭐⭐ JAN-EXEC Phase 7, package L17b1 — D74 to D76 (REG-D-166 (3); the lead's ruling (B)) — THE ASSURANCE STAGE AT A REJECTED
											     SIGN-OFF. Offered ONLY on a unit its declared reviews rejected whose round has no stage record yet, as the server reads it
											     (`assuranceStageOffer`), once per round: the narrative's chapter, the Hypothesizer, and — on an open recurrence — the
											     Unsticking Agent, each recorded. It records no Decision and moves no state, so it asks for no rationale. -->
											{#if data.assuranceStageByPwu[p.id]}
												<!-- ⭐ L17c-2b — design D106 (1) (`REG-F-540`) — ~~`use:enhance`~~: the page reloaded after a refused press too (`reloadAfterRefusal`). -->
												<form method="POST" action="?/runAssuranceStage" use:enhance={reloadAfterRefusal} class="findingform">
													<input type="hidden" name="pwuId" value={p.id} />
													<button class="mini" type="submit" data-testid="run-assurance-stage">Run the assurance stage</button>
												</form>
											{/if}
											<!-- ⭐⭐ JAN-EXEC Phase 7, package L17b2 — D73 (the lead's ruling 7) — ASK THE HISTORIAN AGAIN. Offered ONLY where the round's Historian did
											     not conclude once — INCONCLUSIVE, refused at its completion, or not run — as the server reads it (`historianAgainByPwu`, the round's rule): its
											     part again, recorded. It records no Decision and moves no state, so it asks for no rationale. -->
											{#if data.historianAgainByPwu[p.id]}
												<!-- ⭐ L17c-2b — design D106 (1) (`REG-F-540`) — ~~`use:enhance`~~: the page reloaded after a refused press too (`reloadAfterRefusal`). -->
												<form method="POST" action="?/rerunHistorian" use:enhance={reloadAfterRefusal} class="findingform">
													<input type="hidden" name="pwuId" value={p.id} />
													<button class="mini" type="submit" data-testid="ask-historian-again">Ask the Historian again</button>
												</form>
											{/if}
											<!-- ⭐⭐ L17b2 — D73, D87 (the lead's ruling 14 and §7) — WHERE NO WAY BACK IS OFFERED BECAUSE THE SPONSOR DECIDES: the case in plain words, as the
											     server words it (`sponsorDecidesByPwu`) — the Historian asks for the sponsor's decision, with its reason as it gave it; or it did not reach a
											     judgment twice — then that no way back is offered and the sponsor decides. -->
											{#if data.sponsorDecidesByPwu[p.id]}
												<span class="hint" data-testid="sponsor-decides">{data.sponsorDecidesByPwu[p.id].said}</span>
											{/if}
											<!-- ⭐⭐ JAN-EXEC Phase 7, package L17c-7 — design D79, amended 2026-12-19 (REG-D-240 (5); REG-F-754; the lead's rulings 183 and 194) — THE
											     ESCALATION PACKAGE, for the admitted sponsor alone, in the sponsor's three cases and on the person's choice alike, as the server reads them
											     (`personDecides`): no longer inside the sponsor's case's statement above, which the person's choice does not have. ⭐ Amended
											     2026-12-24 — the page's two ordinary ways back, above, are not shown beside it: the sponsor's own forms name the round. -->
											{@const escalation = data.sponsorEscalationByPwu?.[p.id]}
											{#if escalation}
												<details open data-testid="sponsor-escalation">
													<summary>Decide how to proceed</summary>
													<p><strong>Objective</strong> {escalation.objective}</p>
													<p><strong>Current work</strong></p>
													<ul>
														{#each escalation.currentUnits as unit (unit.id)}
															<li>{unit.title} <code>{unit.id}</code> — {unit.workLifecycleState}, {unit.executionState}, {unit.assuranceState}</li>
														{/each}
													</ul>
													<p><strong>Rejecting criteria</strong></p>
													<ul>
														{#each escalation.blockers as blocker (`${blocker.assessmentId}/${blocker.criterionId}`)}
															<li><strong>{blocker.criterionId}</strong> {blocker.rationale} ({blocker.assessmentId})</li>
														{/each}
													</ul>
													<p><strong>Narrative and tactics</strong></p>
													{#each escalation.narrative as chapter (chapter.artifactId)}
														{#if chapter.leftOut}
															<p>Chapter {chapter.artifactId} {chapter.leftOut}.</p>
														{:else}
															<ul aria-label={`Chapter ${chapter.artifactId}`}>
																{#each chapter.statements as statement}
																	<li>{statement.text} [{statement.cites.join(', ')}]</li>
																{/each}
															</ul>
														{/if}
													{/each}
													{#each escalation.priorRecoveries as recovery (recovery.decisionId)}
														<p>{recovery.selectedOption === 'RERUN_REJECTED_WORK' ? 'Reset for re-run' : 'Replacement recorded'} on round {recovery.roundId} ({recovery.decisionId})</p>
													{/each}
													{#each escalation.tactics as tactic (tactic.artifactId)}
														{#if tactic.record}
															<dl>
																<dt>Prior tactic</dt><dd>{tactic.record.priorTactic}</dd>
																<dt>Result</dt><dd>{tactic.record.whatItProduced}</dd>
																<dt>Reason for change</dt><dd>{tactic.record.whyChange}</dd>
																<dt>New tactic</dt><dd>{tactic.record.newTactic}</dd>
																<dt>Expected improvement</dt><dd>{tactic.record.expectedImprovement}</dd>
																{#if tactic.record.faultElsewhere}
																	{@const { unit, why } = tactic.record.faultElsewhere}
																	<dt>Fault seen in another unit’s work</dt><dd>{[unit, why].filter(Boolean).join(': ')}</dd>
																{/if}
															</dl>
														{:else}
															<p>Tactic record {tactic.artifactId} could not be read.</p>
														{/if}
													{/each}
													<p><strong>Cited records</strong> {escalation.evidence.map((record) => record.id).join(', ') || 'None'}</p>
													{#if escalation.stoppedDecisionId}
														<p>The sponsor recorded Stop ({escalation.stoppedDecisionId}).</p>
													{/if}
													{#if form?.sponsorStop?.pwuId !== p.id && escalation.options.rerunInPlace}
														<form method="POST" action="?/rerunRejectedWork" use:enhance={reloadAfterRefusal}>
															<input type="hidden" name="pwuId" value={p.id} />
															<input type="hidden" name="roundId" value={escalation.roundId} />
															<label>Reason for re-running this unit <textarea name="rationale" required></textarea></label>
															<button class="mini" type="submit">Re-run in place</button>
														</form>
													{/if}
													{#if form?.sponsorStop?.pwuId !== p.id && escalation.options.candidates.length > 0}
														<form method="POST" action="?/sendWorkBack" use:enhance={reloadAfterRefusal}>
															<input type="hidden" name="pwuId" value={p.id} />
															<input type="hidden" name="roundId" value={escalation.roundId} />
															<label>Earlier unit
																<select name="targetId" required>
																	<option value="">Choose a unit</option>
																	{#each escalation.options.candidates as candidate (candidate.id)}
																		<option value={candidate.id}>{candidate.title} ({candidate.id})</option>
																	{/each}
																</select>
															</label>
															<label>Reason for sending the work back <textarea name="rationale" required></textarea></label>
															<button class="mini" type="submit">Send work back</button>
														</form>
													{/if}
													{#if form?.sponsorStop?.pwuId !== p.id && escalation.options.stop}
														<form method="POST" action="?/stopSponsorRecovery" use:enhance={reloadAfterRefusal}>
															<input type="hidden" name="pwuId" value={p.id} />
															<input type="hidden" name="roundId" value={escalation.roundId} />
															<label>Reason for stopping <textarea name="rationale" required></textarea></label>
															<button class="mini" type="submit">Stop</button>
														</form>
													{/if}
												</details>
											{/if}
											<!-- ⭐⭐ JAN-EXEC Phase 7, package L17c-2 — row 2 (REG-F-677; design D73 amended; the lead's §8.3 ruling 3, §8.4 rulings 11 and 13) — A HISTORIAN'S
											     ASSESSMENT OF THE ROUND THAT NO STAGE RECORD NAMES, named in an element of its own beside the round's offers, as the server words it
											     (`historianRecordMissingByPwu`): one sentence for each such assessment, in the asks' order — the round's rule counts each as an ask that did
											     not conclude. Shown wherever the round's reading holds one, save while its stage or its re-ask runs. -->
											{#if data.historianRecordMissingByPwu[p.id]}
												<span class="hint" data-testid="historian-record-missing">{data.historianRecordMissingByPwu[p.id].join(' ')}</span>
											{/if}
											<!-- REJECTION IS OFFERED ONLY WHERE A BLOCKING FINDING ACTUALLY STANDS (S-1b / B-3).
											     The predicate is the SAME question the engine's `hasBlockingObservationFor` asks —
											     a BLOCKING/CRITICAL observation whose subjectObjectIds include this PWU — so the
											     affordance and the gate cannot disagree about whether the act is available. The
											     form CITES the finding; it does not create one.
											     ⭐ L17c-7 (D79, amended 2026-12-24) — never on a person's step, which only the sponsor can decide or abandon. -->
											{#each p.personStep ? [] : data.observations.filter((o) => (o.severity === 'BLOCKING' || o.severity === 'CRITICAL') && o.subjectObjectIds.includes(p.id)) as o (o.id)}
												<form method="POST" action="?/rejectPwu" use:enhance={reread}>
													<input type="hidden" name="pwuId" value={p.id} />
													<input type="hidden" name="observationId" value={o.id} />
													<input type="hidden" name="reason" value={o.statement} />
													<button class="mini" type="submit" data-testid="reject-pwu"
														>Reject (cite finding)</button
													>
												</form>
											{/each}
										{:else if p.workLifecycleState === 'SATISFIED'}
											<span class="done">✓ satisfied</span>
										{:else if p.workLifecycleState === 'ABANDONED'}
											<span class="muted">abandoned</span>
										{:else}
											<span class="muted">{p.workLifecycleState}</span>
										{/if}
										<!-- ABANDON is offered wherever the work is still ACTIVE — the machine's own
										     `Any active -> ABANDONED` (S-1, REG-F-077). One button performs three
										     commands atomically: it AUTHORIZES (a governance Decision naming this
										     PWU) and then abandons. Two buttons would be wrong here, unlike
										     promotion: an abandonment authority that outlived a cancelled click
										     would be a standing permission to discard someone's work.
										     ⭐ L17c-7 (D79, amended 2026-12-24) — a person's step is abandoned by the sponsor alone, so it is offered to no other session;
										     amended 2027-01-01: and not once it is accepted. -->
										{#if !['SATISFIED', 'ABANDONED', 'REJECTED', 'SUPERSEDED', 'INVALIDATED'].includes(p.workLifecycleState) && (!p.personStep || (data.sponsorCanReviewPersonStep && !p.personStepOver))}
											<form method="POST" action="?/abandonPwu" use:enhance={reread}>
												<input type="hidden" name="pwuId" value={p.id} />
												<!-- ⭐ P7-6R R-1c — abandoning a WAITING unit is the person's Decision too, so it asks why; as the sponsor's Abandon is. -->
												{#if data.recoveryByPwu[p.id] || p.personStep}
													<input
														name="reason"
														placeholder="Why abandon?"
														required
														data-testid="abandon-rationale"
													/>
												{/if}
												<button class="mini" type="submit">Abandon</button>
											</form>
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{:else if tab === 'execution'}
		<div class="panel">
			<h2>Execution — plans that perform PWU Instances</h2>
			<p class="hint">
				An Execution Plan is a distinct object that <em>performs</em> a PWU Instance through temporal steps.
				It is not the Professional Work Graph, and it is not named a "workflow" here except for temporal execution
				machinery.
			</p>
			<p class="hint dim" data-testid="exec-plan-actions-note">
				Plans are driven step-by-step (Start · Complete · Fail · Retry) and completed / failed / cancelled as a
				whole. A COMPLETED plan is an <b>execution-axis</b> fact — never assurance: a PWU turns green only when its
				assurance is SATISFIED (INV-5). Each step shows its attempt history (JAN-EXECPLAN Tier 3).
			</p>
			{#if form?.error}<p class="err" role="alert" data-testid="exec-error">{form.error}</p>{/if}
			{#if !plansByPwu.length}
				<p class="none" data-testid="exec-empty">No execution plans for this undertaking.</p>
			{/if}
			{#each plansByPwu as group (group.pwuId)}
				<div class="planpwu" data-testid="exec-pwu-group">
					<h3 class="pwuhead">
						{group.title} <span class="mono dim">{group.pwuId.slice(0, 14)}…</span>
					</h3>
					{#each group.plans as pl (pl.id)}
						<div class="plancard" data-testid="exec-plan">
							<div class="planhead">
								<span class="mono">{pl.id.slice(0, 14)}…</span>
								<span class="tag" data-testid="plan-status">{pl.status}</span>
								{#if pl.planVersion !== undefined}<span class="dim">v{pl.planVersion}</span>{/if}
								{#if pl.status === 'ACTIVE'}
									<!-- Plan-terminal actions (DWP-05). CompleteExecutionPlan's engine guard is the success
									     allow-list; a rejection surfaces verbatim above. COMPLETED ≠ green (INV-5). -->
									<form method="POST" action="?/completePlan" use:enhance class="inlineform">
										<input type="hidden" name="planId" value={pl.id} />
										<button class="mini" data-testid="plan-complete">Complete plan</button>
									</form>
									<form method="POST" action="?/failPlan" use:enhance class="inlineform">
										<input type="hidden" name="planId" value={pl.id} />
										<button class="mini" data-testid="plan-fail">Fail plan</button>
									</form>
								{/if}
								{#if pl.status === 'ACTIVE' || pl.status === 'APPROVED'}
									<!-- Cancel plan is offered ONLY where the ExecutionPlan.status machine permits →CANCELLED — from
									     APPROVED or ACTIVE (transitions.data.ts). The prior `!== 'CANCELLED'` gate tempted a
									     machine-forbidden CancelExecutionPlan on a COMPLETED/FAILED/SUPERSEDED/PROPOSED plan (the engine
									     would reject it); this is the same command-backed-allowlist discipline as the step actions (F-11). -->
									<form method="POST" action="?/cancelPlan" use:enhance class="inlineform">
										<input type="hidden" name="planId" value={pl.id} />
										<button class="mini" data-testid="plan-cancel">Cancel plan</button>
									</form>
								{/if}
							</div>
							{#if !pl.steps.length}<p class="none">No steps.</p>{/if}
							<ol class="steps">
								{#each pl.steps as s (s.id)}
									<li class="step" data-testid="exec-step">
										<span class="st {s.tone}" data-testid="step-state">{s.stepState}</span>
										<span class="stype">{s.stepType}</span>
										<span class="spurpose">{s.purpose}</span>
										{#if s.runtimeBindingId}<span class="dim mono">rb {s.runtimeBindingId.slice(0, 10)}…</span
											>{/if}
										<span class="stepacts">
											{#each s.advanceCommands as cmd (cmd)}
												{#if cmd === 'complete'}
													<!-- Complete names its produced output + provenance. Empty + non-AI = a HUMAN no-output
													     completion the floor gate admits; an AI-produced output whose floor is unsatisfied is
													     REJECTED by the §8.4 gate (surfaced verbatim above). -->
													<form
														method="POST"
														action="?/completeStep"
														use:enhance
														class="inlineform completeform"
													>
														<input type="hidden" name="planId" value={pl.id} />
														<input type="hidden" name="stepId" value={s.id} />
														<input
															name="outputArtifactId"
															placeholder="output id"
															class="tinyinput"
															data-testid="complete-output"
														/>
														<label class="ailbl"
															><input
																type="checkbox"
																name="aiProduced"
																value="true"
																data-testid="complete-ai"
															/> AI</label
														>
														<button class="mini" data-testid="step-action-complete">Complete</button>
													</form>
												{:else if cmd === 'start'}
													<!-- Start ONLY on the startable step (DWP-01 start-gate): the first non-terminal step whose
													     predecessors are all terminal-success. A later QUEUED step is not startable → no Start (the
													     engine's startExecutionStep gate would reject an out-of-order start; the UI does not tempt it). -->
													{#if data.startableStepByPlan[pl.id]?.includes(s.id)}
														<form method="POST" action="?/startStep" use:enhance class="inlineform">
															<input type="hidden" name="planId" value={pl.id} />
															<input type="hidden" name="stepId" value={s.id} />
															<button class="mini" data-testid="step-action-start">Start</button>
														</form>
													{/if}
												{:else}
													<form method="POST" action="?/{STEP_ACTION[cmd]}" use:enhance class="inlineform">
														<input type="hidden" name="planId" value={pl.id} />
														<input type="hidden" name="stepId" value={s.id} />
														<button class="mini" data-testid="step-action-{cmd}">{STEP_LABEL[cmd]}</button>
													</form>
												{/if}
											{/each}
											<!-- JAN-EXECREM WP-15 (F-29): the plan-status condition that used to live HERE is GONE, and its
											     deletion is the fix rather than an omission. `controlCommands` is now filtered by the
											     read-model against the command's own declared `planLiveness` (STEP_COMMAND_SPECS), so
											     cancel/wait survive a superseded plan and skip/resolve do not — the same rule the engine
											     enforces, read from the same declaration. Four sibling affordances each grew their own copy
											     of this condition here; RETRY never got one, and nothing made that omission visible. A
											     condition in the template is a sixth copy of a rule the engine already owns. -->
											<!-- RPH-EXE-008 (JAN-RETRYCAP / N-12). The retry button is withheld at the cap because the
											     engine would refuse it — and these actions used to be named ONLY in that refusal, which
											     nobody sees now that the click is gone. The list comes from the read-model, which got it
											     from the same `retryDecision` that withheld the button, so the notice and the withholding
											     cannot disagree. Not a condition on stepState or attempt counts: the presence of the
											     field IS the condition. -->
											{#if s.retryExhaustion}
												<span class="mini muted" data-testid="step-retry-exhausted">
													RPH-EXE-008: retry cap reached — select {s.retryExhaustion.permittedControlActions.join(
														', '
													)}
												</span>
											{/if}
											<!-- ⭐ P7-6R R-1d (RD2; REG-F-466) — a step WAITING for a person's choice offers none of its own
											     controls: Resume and Cancel run nothing, and the choice is made on the unit's row. -->
											{#if data.awaitingChoiceStepIds.includes(s.id)}
												<span class="mini muted" data-testid="step-awaits-choice"
													>waits for a person's choice — re-run the review, re-run the work, or abandon, on the
													unit's row</span
												>
											{/if}
											{#each data.awaitingChoiceStepIds.includes(s.id) ? [] : s.controlCommands as ctl (ctl)}
												<form method="POST" action="?/{STEP_CONTROL_ACTION[ctl]}" use:enhance class="inlineform">
													<input type="hidden" name="planId" value={pl.id} />
													<input type="hidden" name="stepId" value={s.id} />
													<button class="mini" data-testid="step-action-{ctl}">{STEP_CONTROL_LABEL[ctl]}</button>
												</form>
											{/each}
											<!-- DR-004 DWP-06 — Prune. NOT a stepState affordance (it is absent from controlCommands by
											     design): a prune is a SYSTEM consequence of a resolved BRANCH, so it is offered only for a
											     step the read-model computed as unreachable. Semantically distinct from the Skip two lines
											     above: Skip is an operator waiver, this is the plan's own declared branch logic excluding
											     the step.
											     CORRECTED 2026-07-25 (JAN-REVREM RW-1). This comment used to claim "prunableStepIds is
											     itself plan-ACTIVE-gated, so this set never tempts a prune the engine would reject". The
											     first clause was true and the CONCLUSION was false: WP-12b also gave Prune a PWU-openness
											     limb (it declares REQUIRES_OPEN_PWU), and a plan on a closed PWU keeps status ACTIVE — so
											     this button was offered for a prune the engine refuses. `prunableStepIds` now routes through
											     the same `planPermitsAffordance` every other affordance uses, reading Prune's own spec row. -->
											{#if data.prunableStepByPlan[pl.id]?.includes(s.id)}
												<form method="POST" action="?/pruneStep" use:enhance class="inlineform">
													<input type="hidden" name="planId" value={pl.id} />
													<input type="hidden" name="stepId" value={s.id} />
													<button class="mini" data-testid="step-action-prune" title="Not reachable — the branch went the other way"
														>Prune</button
													>
												</form>
											{/if}
											{#if s.belowQueued}
												<span class="dim" data-testid="step-belowqueued"
													>no advance command in the domain (below QUEUED)</span
												>
											{/if}
										</span>
										{#if data.attemptsByStepId[s.id]?.length}
											<ol class="attempts" data-testid="step-attempts">
												{#each data.attemptsByStepId[s.id] as at (at.idempotencyKey)}
													<li class="attempt" data-testid="step-attempt">
														<span class="dim">#{at.attemptNumber}</span>
														<span class="st {attemptTone(at.state)}">{at.state}</span>
														{#if at.runtimeBindingId}<span class="dim mono"
																>rb {at.runtimeBindingId.slice(0, 8)}…</span
															>{/if}
														{#if at.error}<span class="dim">{at.error}</span>{/if}
														{#if at.aiNoBinding}<span class="advisory" data-testid="attempt-ai-nobinding"
																>⚠ AI step, no runtime binding</span
															>{/if}
													</li>
												{/each}
											</ol>
										{/if}
									</li>
								{/each}
							</ol>
							<!-- DR-004 DWP-06 — the transitions (edge) plane. READ-ONLY: it EXPLAINS the affordances derived
							     above and drives nothing itself (F-11). Transitions are immutable after propose (DS-004 F-4),
							     so there is deliberately no edit control. A linear plan has no transitions[] and renders no
							     panel at all — the D1 back-compat degenerate must look exactly as it did before this DWP.
							     Dispositions are the interpreter's own verdict in EXECUTION vocabulary only: SATISFIED means
							     "this edge is live", never "assured" (INV-5), hence the neutral tone rather than success. -->
							{#if data.transitionRowsByPlan[pl.id]?.length}
								<div class="flowgraph" data-testid="plan-transitions">
									<h4 class="flowhead">
										Flow <span class="dim"
											>— {data.transitionRowsByPlan[pl.id].length} transition(s); an edge is live when SATISFIED</span
										>
									</h4>
									<ol class="edges">
										{#each data.transitionRowsByPlan[pl.id] as t (t.key)}
											<li class="edge" data-testid="plan-transition">
												<span class="edgeends"
													>{t.sourceLabel} <span class="arrow">→</span> {t.targetLabel}</span
												>
												<span class="tag" data-testid="transition-role">{t.role}</span>
												<span
													class="st {dispositionTone(t.disposition)}"
													data-testid="transition-disposition">{t.disposition}</span
												>
												{#if t.conditionText}
													<span class="cond dim" data-testid="transition-condition">when {t.conditionText}</span
													>
												{/if}
											</li>
										{/each}
									</ol>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/each}

			<!-- DWP-04 (Tier 2, fork C): the Undertaking execution SEQUENCE + the layerHandoff advisory. Instances are
			     arranged by their TYPES' hand-off DEPENDENCY (a partial order — a shared layer is concurrent), NOT an
			     execution schedule (§9.1). The advisory is a coherence check that gates NOTHING. -->
			<h3 class="t2head">Execution sequence — hand-off dependency</h3>
			<p class="hint dim" data-testid="seq-caveat">
				Instances arranged by their PWU Types' hand-off dependency — a partial order (a shared layer runs
				independently), NOT an execution schedule (§9.1). The advisory below is a coherence surface; it gates
				nothing (fork C).
			</p>
			{#each data.sequence.layers as layer (layer.index)}
				<div class="seqlayer" data-testid="seq-layer">
					<span class="dim seqlabel">dep {layer.index + 1}</span>
					{#each layer.instances as si (si.id)}
						<span
							class="seqinst"
							class:flagged={advisoryConsumerIds.has(si.id)}
							data-testid="seq-instance">{si.title} <span class="tag">{si.executionState || '—'}</span></span
						>
					{/each}
				</div>
			{/each}
			{#if data.sequence.unplaced.length}
				<div class="seqlayer">
					<span class="dim seqlabel">unplaced</span>
					{#each data.sequence.unplaced as si (si.id)}
						<span class="seqinst" data-testid="seq-unplaced"
							>{si.title} <span class="tag">{si.executionState || '—'}</span>
							<span class="dim">({si.reason})</span></span
						>
					{/each}
				</div>
			{/if}
			{#if data.sequence.advisories.length}
				<div class="advisories" data-testid="seq-advisories">
					{#each data.sequence.advisories as a (a.consumerInstanceId + a.producerTypeId + a.artifact)}
						<p class="advisory" data-testid="seq-advisory">⚠ {a.consumerTitle}: {a.detail}</p>
					{/each}
				</div>
			{:else}
				<p class="dim" data-testid="seq-noadvisory">No hand-off coherence advisories.</p>
			{/if}
		</div>
	{:else if tab === 'assurance'}
		<!-- DR-002 W-5 — SPEC-001 O-8-R1: "A Surface presenting a PWU SHALL disclose that PWU's material
		     uncertainty." Three states, and collapsing any two of them is O-8-R7: "not yet assessed" is SILENCE,
		     "none declared" is a validator's FINDING, and only the second means anything was settled. The count is
		     exposed for O-8-R2 — "absence of a disclosure SHALL be reportable, not merely undetectable" — so a
		     region that silently renders nothing can be caught rather than read as "nothing to report". -->
		<div class="panel">
			<h2>Material uncertainty</h2>
			<p class="hint">
				What the assurance left unresolved, per PWU. <b>Not yet assessed</b> means nobody has looked;
				<b>none declared</b> means a validator looked and recorded nothing outstanding. They are different
				facts and are never shown alike.
			</p>
			<div class="disclosures" data-disclosure-count={data.disclosures.reduce((n, d) => n + d.disclosedCount, 0)}>
				{#each data.disclosures as d (d.subjectId)}
					<div class="disclosure" data-disclosure={d.state}>
						<span class="dtitle">{pwuTitleById.get(d.subjectId) ?? d.subjectId}</span>
						{#if d.state === 'DECLARED'}
							<ul>
								{#each d.statements as s, i (`${d.subjectId}-${i}`)}<li>{s}</li>{/each}
							</ul>
						{:else if d.state === 'NONE_DECLARED'}
							<span class="dnone">No residual uncertainty declared</span>
						{:else}
							<span class="dunknown">Not yet assessed</span>
						{/if}
					</div>
				{/each}
				{#if !data.disclosures.length}
					<p class="dim">This Undertaking owns no PWUs to disclose against.</p>
				{/if}
			</div>
		</div>
		<!-- ── THE EVIDENCE STAGE (JAN-SLICE-SWP-06) ────────────────────────────────────────────────────────────
		     ⚠ IT SITS IN THE ASSURANCE TAB, BESIDE THE SIGN-OFF IT SUPPORTS, and that placement is the argument.
		     `ProposeEvidence`, `AdmitEvidence` and `SubmitEvidenceForAssessment` appeared ZERO times anywhere in
		     this app, so an operator could sign work off through this workbench having produced nothing — while
		     the ENGINE Slice E2E-001 asserts on the other plane that an assessment must name BOTH what it
		     assessed AND the evidence it considered. Put on its own page, the evidence stage would be a thing you
		     could skip; here it is a thing you can see you skipped.

		     ⚠ THE THREE ACTS ARE THREE BUTTONS BECAUSE THEY ARE THREE PROFESSIONAL ACTS. Proposing is a claim
		     that something exists; ADMITTING is a judgement that it is admissible (the engine's own
		     `evidenceAdmissibility` decides, on provenance, content, scope and limitations); SUBMITTING offers it
		     against a declared requirement. Collapsing them into one "add evidence" button would hide the
		     admission judgement, which is the only one of the three that can refuse. -->
		<div class="panel">
			<h2>Evidence</h2>
			<p class="hint">
				Evidence is <b>proposed</b>, then <b>admitted</b> — admission is a judgement the engine makes on
				provenance, content and stated scope, and it can refuse — then <b>submitted</b> to the open
				assessment. An assessment that considered nothing records exactly that.
			</p>
			<!-- ⚠ THE REFUSAL MUST BE VISIBLE, OR ADMISSION IS A BUTTON THAT SILENTLY DOES NOTHING. Admission is the
			     one act here the ENGINE can refuse — `evidenceAdmissibility` judges provenance, content, scope and
			     limitations — and this panel rendered no error at all, so a refused admission looked identical to
			     an unclicked button. The other two `form?.error` sites on this page are on the overview and
			     execution tabs; neither is reachable from here. -->
			{#if form?.error}<p class="err" role="alert" data-testid="evidence-error">{form.error}</p>{/if}
			<form method="POST" action="?/proposeEvidence" use:enhance class="evidence-form">
				<select name="pwuId" aria-label="Work unit this evidence is about" required>
					{#each data.pwuList.filter((p) => p.takesEvidence) as p (p.id)}
						<option value={p.id}>{p.title}</option>
					{/each}
				</select>
				<select name="evidenceType" aria-label="Kind of evidence">
					<option value="ARTIFACT">ARTIFACT</option>
					<option value="TEST_RESULT">TEST_RESULT</option>
					<option value="REVIEW">REVIEW</option>
					<option value="MEASUREMENT">MEASUREMENT</option>
				</select>
				<input name="scope" placeholder="What this evidence covers (its scope)" />
				<input name="contentUri" placeholder="Where it lives (a reference)" />
				<button class="mini" type="submit">Propose evidence</button>
			</form>
			<p class="hint">
				⚠ This table lists every Evidence object in the <b>workspace</b>, not only this Undertaking's. An
				Evidence object names no subject — it supports a <em>claim</em>, and the claim names the subject — so
				there is no one-hop binding to scope it by, and evidence supporting no claim yet has none at all. The
				<em>acts</em> below are scoped: they are offered only while this Undertaking has an assessment open to
				evidence.
			</p>
			<table data-evidence-count={data.evidence.length}>
				<thead>
					<tr><th>Evidence</th><th>Type</th><th>Scope</th><th>Status</th><th>Acts</th></tr>
				</thead>
				<tbody>
					{#each data.evidence as e (e.id)}
						<tr data-evidence-id={e.id}>
							<td>{e.id}</td>
							<td>{e.evidenceType || '—'}</td>
							<td>{e.scope || '—'}</td>
							<td><span class="tag" data-evidence-status={e.status}>{e.status}</span></td>
							<td>
								<div class="acts">
									<!-- ⚠ NO ASSESSMENT OPEN, NO ACT. Both acts need a scoped open assessment to admit to
									     or submit against; without one the server refuses with "Missing evidence or PWU."
									     On a fresh workbench the seed leaves ZERO open assessments while sixteen ADMISSIBLE
									     evidence rows render, so every Submit button offered here could only produce that
									     error. An affordance whose sole outcome is a refusal is worse than none. -->
									{#if data.evidenceSubjectPwuId}
									<!-- The affordance follows the ENGINE's precondition, not a guess: `admitEvidence`
									     declares `fromStates('PROPOSED')`, so admission is offered exactly there. -->
									{#if e.status === 'PROPOSED'}
										<form method="POST" action="?/admitEvidence" use:enhance>
											<input type="hidden" name="evidenceId" value={e.id} />
											<input type="hidden" name="pwuId" value={data.evidenceSubjectPwuId} />
											<button class="mini" type="submit">Admit</button>
										</form>
									{:else if e.status === 'ADMISSIBLE'}
										<form method="POST" action="?/submitEvidence" use:enhance>
											<input type="hidden" name="evidenceId" value={e.id} />
											<input type="hidden" name="pwuId" value={data.evidenceSubjectPwuId} />
											<button class="mini" type="submit">Submit for assessment</button>
										</form>
									{/if}
									{/if}
								</div>
							</td>
						</tr>
					{/each}
					{#if !data.evidence.length}
						<tr><td colspan="5" class="dim">No Evidence objects exist in this workspace.</td></tr>
					{/if}
				</tbody>
			</table>
		</div>
		<div class="panel">
			<h2>Assurance — §38 Assurance Workbench</h2>
			<p class="hint">
				The §38 Assurance View — folded from the governed event stream, not the object store. Every §38 field is
				sourced except <b>missing evidence</b> (its events are unbuilt); unsourced fields read <b>unknown</b>,
				never a false “none”.
			</p>
			<table>
				<thead
					><tr
						><th>Assessment</th><th>Policy</th><th>State</th><th>Disposition</th><th>Independence</th><th
							>Validator</th
						></tr
					></thead
				>
				<tbody>
					{#each data.assessments as a (a.id)}
						<tr
							><td class="mono">{a.id.slice(0, 14)}…</td><td>{a.policy}</td><td
								><span class="tag">{a.state}</span></td
							><td>{a.disposition || '—'}</td><td
								><span class="tag">{a.independenceStatus || 'unknown'}</span></td
							><td class="mono"
								>{a.validatorIdentity ? `${a.validatorIdentity}@${a.validatorVersion}` : 'unknown'}</td
							></tr
						>
						<tr class="detail">
							<td></td>
							<td colspan="5">
								<div class="kv"><span>Claims evaluated</span><b>{a.claimsEvaluated.join(', ') || 'none'}</b></div>
								{#if a.criteria.evaluated + a.criteria.stipulated > 0}
									<div class="kv" data-testid="assessment-criteria">
										<span>Criteria</span><b
											>{a.criteria.evaluated} evaluated{a.criteria.stipulated
												? ` · ${a.criteria.stipulated} stipulated by the test, not reviewed`
												: ''}</b
										>
									</div>
								{/if}
								<div class="kv">
									<span>Evidence considered</span><b>{a.evidenceConsidered.join(', ') || 'none'}</b>
								</div>
								<div class="kv">
									<span>Missing evidence</span><b
										>{a.missingEvidence.length ? a.missingEvidence.join(', ') : 'none'}</b
									>
								</div>
								<div class="kv"><span>Control actions</span><b>{a.controlActions.join(', ') || 'none'}</b></div>
								<div class="kv">
									<span>Findings</span><b
										>{a.findings.length
											? a.findings.map((f) => `${f.code} [${f.severity}]`).join('; ')
											: 'none'}</b
									>
								</div>
								<div class="kv">
									<span>Waivers</span><b
										>{a.waivers.length ? a.waivers.map((w) => w.status).join('; ') : 'none'}</b
									>
								</div>
								<div class="kv">
									<span>Invalidation</span><b
										>{a.invalidations.length ? a.invalidations.map((i) => i.status).join('; ') : 'valid'}</b
									>
								</div>
								{#if a.openConditions.length}
									<div class="kv"><span>Open conditions</span><b>{a.openConditions.join('; ')}</b></div>
								{/if}
							</td>
						</tr>
					{/each}
					{#if !data.assessments.length}<tr><td colspan="6" class="none">No assessments.</td></tr>{/if}
				</tbody>
			</table>

			{#each data.applicablePolicies as ap (ap.pwuId)}
				<h3>Applicable policies — {ap.pwuTitle}</h3>
				<table>
					<thead><tr><th>Policy</th><th>Applies via</th><th>Assessment</th></tr></thead>
					<tbody>
						{#each ap.rows as r (r.policyId)}
							<!-- ⭐ L17c-7 (D79, amended 2026-12-31) — a declared policy that the kernel leaves out is not called required: the kernel's reason stands there instead. -->
							<tr
								><td class="mono">{r.policyId}</td><td><span class="tag">{r.source}</span></td><td
									>{#if r.assessed}{r.disposition || 'ASSESSING'}
									{:else if r.applicabilityOutcome && r.applicabilityOutcome !== 'REQUIRED'}DOES NOT GOVERN: {r.applicabilityOutcome}
									{:else}<span class="req"
											>REQUIRED — UNASSESSED</span
										>{/if}</td
								></tr
							>
						{/each}
					</tbody>
				</table>
			{/each}

			{#if data.observations.length}
				<h3>Observations</h3>
				{#each data.observations as o (o.id)}<div class="obs">
						<span class="sev">{o.severity}</span>
						{o.statement} <span class="disp">({o.disposition})</span>
					</div>{/each}
			{/if}
		</div>
	{:else if tab === 'decisions'}
		<div class="panel">
			<h2>Decisions — governance acts</h2>
			<table>
				<thead><tr><th>Decision</th><th>Type</th><th>Status</th><th>Rationale</th></tr></thead>
				<tbody>
					{#each data.decisions as dc (dc.id)}<tr><td class="mono">{dc.id.slice(0, 14)}…</td><td
								>{dc.type}</td
							><td><span class="tag">{dc.status}</span></td><td>{dc.rationale}</td></tr
						>{/each}
					{#if !data.decisions.length}<tr><td colspan="4" class="none">No decisions.</td></tr>{/if}
				</tbody>
			</table>
		</div>
	{:else if tab === 'baselines'}
		<div class="panel">
			<h2>Baselines — authoritative promotions</h2>
			<table>
				<thead><tr><th>Baseline</th><th>Type</th><th>Status</th><th>Items</th></tr></thead>
				<tbody>
					{#each data.baselines as b (b.id)}<tr><td class="mono">{b.id.slice(0, 14)}…</td><td>{b.type}</td
							><td><span class="tag" class:auth={b.status === 'AUTHORITATIVE'}>{b.status}</span></td><td
								>{b.items}</td
							></tr
						>{/each}
					{#if !data.baselines.length}<tr><td colspan="4" class="none">No baselines.</td></tr>{/if}
				</tbody>
			</table>
		</div>
	{:else}
		<!-- W4-INC-1 (WP-4-007): the intent-to-baseline TRACEABILITY surface, consuming the rph-projections
		     traceabilityProjector (W2-INC-3). A derived, read-only typed-link view — never authoritative state. -->
		<div class="panel" data-testid="traceability-panel">
			<h2>Traceability — typed intent-to-baseline links</h2>
			<p class="hint">
				Derived from the event log (rebuildable projection); scoped to this Undertaking's PWUs. Carries no
				authority.
			</p>
			<div class="trace-counts">
				{#each Object.entries(data.trace.counts) as [type, n] (type)}
					<span class="tag" data-trace-type={type}>{type} · {n}</span>
				{/each}
			</div>
			<table>
				<thead><tr><th>From</th><th>Link</th><th>To</th></tr></thead>
				<tbody>
					{#each data.trace.links as l, i (i)}
						<tr>
							<td class="mono">{l.from.slice(0, 16)}…</td>
							<td><span class="tag">{l.type}</span></td>
							<td class="mono">{l.to.slice(0, 16)}…</td>
						</tr>
					{/each}
					{#if !data.trace.links.length}
						<tr><td colspan="3" class="none">No traceability links.</td></tr>
					{/if}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<style>
	/* DR-002 W-1 — the workbench manages its own scrolling, which is what `+layout.svelte` has always promised on
	   its behalf when it applies `.content.full { padding: 0; overflow: hidden }` to this route. Until now the
	   promise was unkept: the page had no vertical scroll container at all, so every tab but `graph` was clipped
	   and unreachable below the fold.

	   FLEX COLUMN, not a plain block, so the graph canvas can FILL the remaining height instead of being told
	   what that height is. Panels below do not need `flex-shrink: 0`: a flex item's initial `min-height: auto`
	   already forbids shrinking below its content, so a tall panel keeps its natural height and pushes this
	   container into overflow — which is exactly the behaviour being restored. */
	.workbench {
		height: 100%;
		padding: 24px;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
	}
	.crumbs {
		font-size: 12px;
		color: var(--outline);
		margin-bottom: 8px;
	}
	.uhead h1 {
		margin: 0 0 4px;
		font-size: 26px;
	}
	.binding {
		margin: 0 0 4px;
		font-size: 12.5px;
		color: var(--on-variant);
	}
	.binding strong {
		color: var(--tertiary);
	}
	.pill {
		font-size: 10px;
		font-weight: 700;
		padding: 2px 7px;
		border-radius: 5px;
		background: var(--tertiary-soft);
		color: var(--tertiary);
	}
	.obj {
		margin: 0;
		font-size: 13px;
		color: var(--on-variant);
	}
	.product {
		color: var(--outline);
	}
	.tabs {
		display: flex;
		gap: 4px;
		margin: 18px 0 14px;
		border-bottom: 1px solid var(--sc);
	}
	.tabs button {
		background: none;
		border: none;
		color: var(--on-variant);
		padding: 9px 14px;
		font-size: 13px;
		cursor: pointer;
		text-transform: capitalize;
		border-bottom: 2px solid transparent;
	}
	.tabs button.sel {
		color: var(--primary);
		border-bottom-color: var(--primary);
		font-weight: 600;
	}
	.legend {
		font-size: 12px;
		color: var(--on-variant);
		margin: 0 0 8px;
	}
	.legend .g {
		color: var(--tertiary);
	}
	.legend .a {
		color: var(--amber);
	}
	.legend .i {
		color: var(--indigo);
	}
	.residual {
		color: var(--amber);
		font-weight: 600;
		font-size: 12.5px;
		margin: 0 0 8px;
	}
	/* `flex: 1 1 auto` replaces a `height: calc(100vh - 320px)` that hardcoded the chrome above it — the same
	   class of unchecked assumption as the layout comment W-1 exists to make true. The canvas now measures the
	   space it is actually given; `min-height` keeps it usable on a short viewport. */
	.flow {
		flex: 1 1 auto;
		min-height: 420px;
		background: var(--surface-low);
		border-radius: 12px;
		overflow: hidden;
	}
	.panel {
		background: var(--surface-low);
		border-radius: 12px;
		padding: 20px;
	}
	.panel h2 {
		margin: 0 0 14px;
		font-size: 17px;
	}
	.panel h3 {
		margin: 20px 0 8px;
		font-size: 14px;
	}
	.panel .hint {
		color: var(--outline);
		font-size: 12px;
		margin: 0 0 12px;
	}
	.instwrap {
		background: var(--sc);
		border-radius: 10px;
		padding: 14px 16px;
		margin: 8px 0 20px;
	}
	.instwrap h3 {
		margin: 0 0 6px;
	}
	.instform {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
	}
	.instform select,
	.instform input {
		background: var(--sc-highest);
		border: 1px solid var(--outline-faint);
		color: var(--on);
		border-radius: 6px;
		padding: 8px 11px;
		font-size: 12.5px;
	}
	.instform button.primary {
		background: var(--primary);
		color: var(--on-primary);
		border: none;
		border-radius: 8px;
		padding: 8px 14px;
		font-weight: 700;
		font-size: 12.5px;
		cursor: pointer;
	}
	.err {
		color: var(--error);
		font-size: 12.5px;
		margin: 8px 0 0;
	}
	.rollup {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.chip {
		background: var(--sc);
		border-radius: 8px;
		padding: 10px 14px;
		font-size: 12px;
		color: var(--on-variant);
	}
	.chip .num {
		font-size: 18px;
		font-weight: 700;
		color: var(--on);
		margin-right: 6px;
	}
	.tablewrap {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 12.5px;
	}
	th {
		text-align: left;
		color: var(--outline);
		font-size: 10px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		padding: 6px 10px;
		border-bottom: 1px solid var(--sc);
	}
	td {
		padding: 9px 10px;
		border-bottom: 1px solid var(--sc);
		color: var(--on-variant);
	}
	.mono {
		font-family: 'Source Code Pro', monospace;
		color: var(--outline);
	}
	.tag {
		font-size: 10px;
		background: var(--sc-highest);
		padding: 2px 7px;
		border-radius: 4px;
		color: var(--on);
	}
	.tag.auth {
		background: var(--indigo-soft);
		color: var(--indigo);
	}
	.none {
		color: var(--outline);
		text-align: center;
	}
	/* Execution plane (DWP-02): per-PWU plan → steps panel. */
	.planpwu {
		margin: 10px 0 16px;
	}
	.pwuhead {
		font-size: 13px;
		margin: 0 0 6px;
		display: flex;
		gap: 8px;
		align-items: baseline;
	}
	.plancard {
		border: 1px solid var(--outline-faint);
		border-radius: 8px;
		padding: 8px 10px;
		margin: 6px 0;
		background: var(--surface-low);
	}
	.planhead {
		display: flex;
		gap: 8px;
		align-items: center;
		margin-bottom: 6px;
	}
	.dim {
		color: var(--outline);
		font-size: 11px;
	}
	ol.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.step {
		display: flex;
		gap: 8px;
		align-items: center;
		font-size: 12px;
		flex-wrap: wrap;
	}
	.stype {
		color: var(--on-variant);
		font-weight: 600;
	}
	.spurpose {
		color: var(--on);
	}
	/* stepState tone → colour. Every StepState maps to a defined tone in rph-projections (state-transition totality,
	   EP-TST-5); these five classes cover all five tones — no stepState renders without a colour. */
	.st {
		font-size: 10px;
		font-weight: 700;
		padding: 2px 7px;
		border-radius: 4px;
		border: 1px solid transparent;
		white-space: nowrap;
	}
	.st.positive {
		color: var(--tertiary);
		border-color: var(--tertiary);
	}
	.st.active {
		color: var(--indigo);
		border-color: var(--indigo);
	}
	.st.negative {
		color: var(--error);
		border-color: var(--error);
	}
	.st.pending {
		color: var(--amber);
		border-color: var(--amber);
	}
	.st.muted {
		color: var(--outline);
		border-color: var(--outline-faint);
	}
	/* UNRESOLVED (WP-10): a settled BRANCH that recorded no arm. It is NOT `muted` — muted means "the branch decided
	   against this edge", and the whole point of the fourth disposition is that no decision exists to have gone
	   either way. It needs operator action (an authorized plan revision or a waivered Skip), so it reads as an
	   attention state rather than as a quiet exclusion. */
	.st.warn {
		color: var(--error);
		border-color: var(--error);
	}
	.stepacts {
		display: inline-flex;
		gap: 6px;
		align-items: center;
		flex-wrap: wrap;
		margin-left: auto;
	}
	.inlineform {
		margin: 0;
		display: inline;
	}
	.completeform {
		display: inline-flex;
		gap: 4px;
		align-items: center;
	}
	.tinyinput {
		width: 96px;
		font-size: 10px;
		padding: 2px 5px;
	}
	.ailbl {
		font-size: 10px;
		color: var(--outline);
		display: inline-flex;
		gap: 2px;
		align-items: center;
	}
	/* DWP-05: per-step attempt history. */
	ol.attempts {
		list-style: none;
		margin: 3px 0 0 18px;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.attempt {
		display: flex;
		gap: 6px;
		align-items: center;
		font-size: 11px;
	}
	/* DR-004 DWP-06: the transitions (edge) plane of a plan. Deliberately typographic, not a canvas — the load-bearing
	   facts (edge role, guard, disposition) are text, and a per-plan canvas would be one graph instance per rendered
	   plan card. Colours come only from the shared tone vocabulary (var tokens), so both themes follow. */
	.flowgraph {
		margin-top: 8px;
		padding-top: 6px;
		border-top: 1px dashed var(--outline-faint);
	}
	.flowhead {
		margin: 0 0 4px;
		font-size: 12px;
		font-weight: 600;
	}
	ol.edges {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.edge {
		display: flex;
		gap: 6px;
		align-items: center;
		flex-wrap: wrap;
		font-size: 11px;
	}
	.edgeends {
		font-weight: 500;
	}
	.arrow {
		color: var(--outline);
		padding: 0 2px;
	}
	.cond {
		font-style: italic;
	}
	/* Tier-2 execution sequence (DWP-04): dependency layers + advisories. */
	.t2head {
		margin-top: 18px;
	}
	.seqlayer {
		display: flex;
		gap: 8px;
		align-items: center;
		flex-wrap: wrap;
		padding: 4px 0;
	}
	.seqlabel {
		min-width: 64px;
		font-size: 11px;
	}
	.seqinst {
		display: inline-flex;
		gap: 6px;
		align-items: center;
		font-size: 12px;
		border: 1px solid var(--outline-faint);
		border-radius: 6px;
		padding: 3px 8px;
	}
	.seqinst.flagged {
		border-color: var(--amber);
	}
	.advisories {
		margin-top: 8px;
	}
	.advisory {
		font-size: 12px;
		color: var(--amber);
		margin: 3px 0;
	}
	.acts {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}
	.acts form {
		margin: 0;
	}
	.person-delivery {
		flex-basis: 100%;
		overflow-wrap: anywhere;
	}
	.person-delivery h4,
	.person-delivery ul,
	.person-delivery dl {
		margin: 0;
	}
	.person-delivery ul {
		padding-inline-start: 1.25em;
	}
	.person-delivery dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0 0.5em;
	}
	.person-delivery dd {
		margin: 0;
	}
	.person-delivery-content {
		white-space: pre-wrap;
	}
	/* The adverse arm carries a required statement, so it needs a row rather than a bare button. */
	.findingform {
		display: inline-flex;
		gap: 6px;
		align-items: center;
	}
	.findingform input {
		background: var(--sc-highest);
		border: 1px solid var(--outline-faint);
		color: var(--on);
		border-radius: 6px;
		padding: 5px 9px;
		font-size: 11.5px;
		min-width: 150px;
	}
	button.mini {
		background: var(--sc-highest);
		color: var(--on);
		border: 1px solid var(--outline-faint);
		border-radius: 6px;
		padding: 4px 9px;
		font-size: 11px;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
	}
	button.mini.primary {
		background: var(--primary);
		color: var(--on-primary);
		border: none;
	}
	.done {
		color: var(--tertiary);
		font-size: 11px;
		font-weight: 700;
	}
	.muted {
		color: var(--outline);
		font-size: 11px;
	}
	.obs {
		font-size: 12.5px;
		padding: 6px 0;
		color: var(--on-variant);
	}
	.sev {
		font-size: 10px;
		background: var(--sc-highest);
		padding: 1px 6px;
		border-radius: 4px;
		margin-right: 6px;
	}
	.disp {
		color: var(--outline);
	}
	tr.detail td {
		padding-top: 2px;
		padding-bottom: 8px;
	}
	.kv {
		display: flex;
		gap: 8px;
		font-size: 11.5px;
		line-height: 1.7;
	}
	.kv span {
		color: var(--outline);
		min-width: 132px;
	}
	.kv b {
		color: var(--on-variant);
		font-weight: 600;
	}
	.req {
		color: var(--error);
		font-weight: 700;
		font-size: 11px;
	}
</style>
