import { gameAssetFallback } from "@summonstats/static-data";
import {
  AnalyticsGridLayout,
  AtmosphereMedia,
  Badge,
  BuildPath,
  BrandLogo,
  ButtonBase,
  CheckboxBase,
  ChoiceBase,
  DataLabel,
  DataPanel,
  EvidenceFinding,
  FieldLabel,
  FindingEvidenceBlock,
  FreshnessIndicator,
  GameAsset,
  IconButton,
  InputBase,
  MatchRowRecipe,
  MetricTile,
  PopoverBase,
  ProgressBase,
  RadioBase,
  RoleIndicator,
  SearchInput,
  SelectBase,
  Skeleton,
  SourceMetadata,
  SurfaceStateView,
  SwitchBase,
  TableFrame,
  TabsList,
  TabButton,
  type SurfaceState,
} from "@summonstats/ui";

const stateExamples: SurfaceState<string>[] = [
  { kind: "ready", data: "Validated presentation data", freshness: "fresh" },
  { kind: "loading" },
  { kind: "queued" },
  { kind: "running" },
  { kind: "empty" },
  { kind: "insufficient_sample" },
  { kind: "invalid_input", safeCode: "invalid_input" },
  { kind: "not_found", safeCode: "not_found" },
  { kind: "rate_limited", safeCode: "rate_limited" },
  { kind: "upstream_unavailable", safeCode: "upstream_unavailable" },
  { kind: "deleted_or_suppressed", safeCode: "deleted_or_suppressed" },
  { kind: "policy_disabled", safeCode: "policy_disabled" },
  { kind: "capability_gated", safeCode: "contract_unavailable" },
  { kind: "unauthorized", safeCode: "unauthorized" },
  { kind: "signed_out", safeCode: "signed_out" },
  { kind: "error", safeCode: "safe_example" },
];

const stateLabels = {
  ready: "Ready",
  loading: "Loading validated data",
  queued: "Refresh queued",
  running: "Refresh running",
  empty: "No eligible records",
  insufficient_sample: "Not enough observations",
  invalid_input: "Input rejected",
  not_found: "Record not found",
  rate_limited: "Rate budget reached",
  upstream_unavailable: "Upstream unavailable",
  deleted_or_suppressed: "Record deleted or suppressed",
  policy_disabled: "Policy disabled",
  capability_gated: "Contract not available",
  unauthorized: "Unauthorized",
  signed_out: "Signed out",
  error: "The request could not be completed safely",
};

export function DesignLab() {
  return (
    <main className="ss-design-surface ss-design-lab">
      <section className="ss-design-lab__hero">
        <AtmosphereMedia
          kind="image"
          poster={{
            url: "/atmosphere/background-landing.poster.review.svg",
            width: 1920,
            height: 1080,
            alt: "",
            rightsReview: "review_only",
          }}
        />
        <div className="ss-design-lab__hero-content">
          <BrandLogo />
          <Badge tone="warning">Development-only · review media</Badge>
          <p className="ss-design-lab__eyebrow">IMMERSIVE-ESPORTS-V1</p>
          <h1>Stable contracts, replaceable visual recipes.</h1>
          <p>
            This route is a deterministic component review surface. It is a 404
            in production and does not call Riot, account, or application APIs.
          </p>
        </div>
      </section>

      <AnalyticsGridLayout className="ss-design-lab__section">
        <DataPanel
          title="Actions and fields"
          description="Native semantics first"
        >
          <div className="ss-design-lab__row">
            <ButtonBase variant="primary">Analyze player</ButtonBase>
            <ButtonBase>Quiet action</ButtonBase>
            <ButtonBase variant="danger">Delete</ButtonBase>
            <ButtonBase busy>Working</ButtonBase>
            <IconButton label="Open compact action">•••</IconButton>
          </div>
          <FieldLabel>
            Riot ID
            <InputBase defaultValue="ÇokUzunBirOyuncuAdı#TR1" />
          </FieldLabel>
          <FieldLabel>
            Platform
            <SelectBase defaultValue="TR1">
              <option value="EUW1">EUW</option>
              <option value="KR">KR</option>
              <option value="TR1">TR</option>
              <option value="NA1">NA</option>
            </SelectBase>
          </FieldLabel>
          <ChoiceBase type="checkbox" label="Remember this public search" />
          <SearchInput aria-label="Search component matrix" />
          <CheckboxBase label="Native checkbox" />
          <RadioBase label="Native radio" name="lab-choice" />
          <SwitchBase label="Privacy-conscious analytics" />
          <PopoverBase summary="Open evidence popover">
            Popover content remains keyboard reachable through native details.
          </PopoverBase>
        </DataPanel>

        <DataPanel title="Metrics" description="Presentation-only values">
          <div className="ss-design-lab__metrics">
            <MetricTile
              label="Champion share"
              value="78%"
              detail="78 / 100 matches"
            />
            <MetricTile label="Confidence" value="High" detail="Method v1.0" />
            <MetricTile
              label="Adjusted rate"
              value="54.8%"
              detail="Sample 86"
            />
          </div>
          <SourceMetadata
            source="Riot facts + versioned projection"
            sample="86 ranked matches"
            confidence="High"
            method="specialist-v1"
            freshness="2 hours ago"
            labels={{
              source: "Source",
              sample: "Sample",
              confidence: "Confidence",
              method: "Method",
              freshness: "Freshness",
            }}
          />
        </DataPanel>

        <DataPanel title="Tabs and progress">
          <TabsList>
            <TabButton selected>Overview</TabButton>
            <TabButton selected={false}>Matches</TabButton>
            <TabButton selected={false}>Methodology</TabButton>
          </TabsList>
          <ProgressBase label="Refresh progress" value={62} />
          <Skeleton label="Loading a metric preview" />
        </DataPanel>

        <DataPanel title="Missing game art">
          <div className="ss-design-lab__asset">
            <GameAsset asset={null} fallback={gameAssetFallback} />
            <p>
              Missing or blocked game art preserves dimensions and leaves data
              usable. Runtime URLs are never built from uncontrolled input.
            </p>
          </div>
        </DataPanel>
      </AnalyticsGridLayout>

      <section className="ss-design-lab__section ss-design-lab__stack">
        <h2>Shared data states</h2>
        {stateExamples.map((state) => (
          <SurfaceStateView key={state.kind} state={state} labels={stateLabels}>
            {(data, freshness) => (
              <p>
                {data} · {freshness}
              </p>
            )}
          </SurfaceStateView>
        ))}
      </section>

      <section className="ss-design-lab__section">
        <EvidenceFinding
          title="Deterministic finding"
          confidence="medium"
          evidence="Evidence: purchase event at 11:42 · rule v3"
        >
          Bu uzun Türkçe örnek, dar ekranlarda taşmadan okunmalı ve bulguyu
          kanıtından ya da metodundan ayırmamalıdır.
        </EvidenceFinding>
      </section>

      <section className="ss-design-lab__section ss-design-lab__stack">
        <h2>Gaming presentation recipes</h2>
        <div className="ss-design-lab__row">
          <DataLabel label="Riot fact" />
          <DataLabel label="SummonStats calculation" tone="calculation" />
          <FreshnessIndicator freshness="fresh" label="Fresh" />
          <RoleIndicator label="Middle" />
        </div>
        <MatchRowRecipe
          result={<strong>Victory</strong>}
          identity={<span>Ahri · Middle</span>}
          statistics={<span>8 / 2 / 11</span>}
          assets={
            <BuildPath label="Observed build path">
              <Badge>Item 1</Badge>
              <Badge>Item 2</Badge>
            </BuildPath>
          }
        />
        <FindingEvidenceBlock
          title="Evidence-linked finding"
          finding="The presentation accepts a validated finding; it does not calculate one."
          evidenceLabel="Evidence"
          evidence="Normalized event reference · rule version"
        />
      </section>

      <section className="ss-design-lab__section">
        <TableFrame label="Dense specialist preview">
          <thead>
            <tr>
              <th>Player</th>
              <th>Champion</th>
              <th>Score</th>
              <th>Sample</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Example#EUW</td>
              <td>Ahri</td>
              <td>84.3</td>
              <td>86</td>
            </tr>
            <tr>
              <td>UzunOyuncuKimliği#TR1</td>
              <td>Orianna</td>
              <td>79.1</td>
              <td>72</td>
            </tr>
          </tbody>
        </TableFrame>
      </section>
    </main>
  );
}
