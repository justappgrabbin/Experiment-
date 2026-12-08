import {
  CENTER_IDS,
  CENTERS,
  CHANNELS,
  HEXAGRAMS,
  hammingDistanceHexagram,
} from './blackBookData.ts';
import {
  CenterId,
  SpaceTimeGraphSnapshot,
  STLink,
  STNode,
  STType,
  STTypeName,
} from './types.ts';

export const ST_TYPE_NAMES: Record<STType, STTypeName> = {
  [STType.FOLLOWS]: 'FOLLOWS',
  [STType.CONTAINS]: 'CONTAINS',
  [STType.EXPRESSES]: 'EXPRESSES',
  [STType.NEAR]: 'NEAR',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'were', 'been',
  'will', 'would', 'could', 'should', 'about', 'there', 'their', 'what', 'when',
  'where', 'which', 'while', 'into', 'onto', 'upon', 'your', 'they', 'them',
  'then', 'than', 'also', 'just', 'only', 'very', 'some', 'more', 'most', 'such',
  'does', 'doing', 'done', 'make', 'made', 'like', 'here', 'each', 'both', 'over',
]);

/**
 * Mark Burgess Semantic Spacetime (SST) Graph Engine.
 * Implements the 4 fundamental directed spacetime link types (FOLLOWS, CONTAINS, EXPRESSES, NEAR)
 * and N4L serialization, seeded with the Human Design Black Book ontology (9 Centers, 64 Gates,
 * 36 Channels, Nuclear Hexagram transitions, and Fu Xi / King Wen / Mawangdui structural links).
 */
export class SemanticSpaceTimeGraph {
  private nodes = new Map<string, STNode>();
  private links = new Map<string, STLink>();
  private epoch = 0;

  constructor() {
    this.seedBlackBookOntology();
  }

  private seedBlackBookOntology(): void {
    // 1. 9 Centers (CONTAINS 64 Gates)
    for (const cid of CENTER_IDS) {
      const c = CENTERS[cid];
      this.upsertNode({
        id: `center:${cid}`,
        label: c.name,
        kind: 'CENTER',
        chapter: 'black_book_centers',
        centerAddress: cid,
        epoch: 0,
        weight: 1.0,
      });
    }

    // 2. 64 Gates + Center CONTAINS Gate + Gate FOLLOWS NuclearGate + Gate EXPRESSES keynote/keywords
    for (let g = 1; g <= 64; g++) {
      const hex = HEXAGRAMS[g];
      const gateNodeId = `gate:${g}`;
      this.upsertNode({
        id: gateNodeId,
        label: `Gate ${g} ${hex.name}`,
        kind: 'GATE',
        chapter: `quarter_${hex.quarter.toLowerCase()}`,
        gateAddress: g,
        centerAddress: hex.center,
        epoch: 0,
        weight: 1.0,
      });

      // STType.CONTAINS (2): Center contains Gate
      this.upsertLink(
        `center:${hex.center}`,
        gateNodeId,
        STType.CONTAINS,
        'contains_gate',
        1.0
      );

      // STType.FOLLOWS (1): Gate -> Nuclear Hexagram developmental core
      this.upsertLink(
        gateNodeId,
        `gate:${hex.nuclearGate}`,
        STType.FOLLOWS,
        'nuclear_projection',
        0.85
      );

      // STType.EXPRESSES (3): Gate expresses its Black Book semantic keywords
      for (const kw of hex.keywords) {
        const kwId = `concept:${kw}`;
        this.upsertNode({
          id: kwId,
          label: kw,
          kind: 'CONCEPT',
          chapter: 'semantic_lexicon',
          gateAddress: g,
          centerAddress: hex.center,
          epoch: 0,
          weight: 0.7,
        });
        this.upsertLink(gateNodeId, kwId, STType.EXPRESSES, 'expresses_theme', 0.8);
      }
    }

    // 3. 36 Channels -> STType.NEAR (4) harmonic electromagnetic pairings
    for (const ch of CHANNELS) {
      this.upsertLink(
        `gate:${ch.gateA}`,
        `gate:${ch.gateB}`,
        STType.NEAR,
        `channel_${ch.id}_${ch.name.toLowerCase().replace(/\s+/g, '_')}`,
        1.0
      );
      this.upsertLink(
        `gate:${ch.gateB}`,
        `gate:${ch.gateA}`,
        STType.NEAR,
        `channel_${ch.id}_${ch.name.toLowerCase().replace(/\s+/g, '_')}`,
        1.0
      );
    }

    // 4. King Wen 32 inverse/complementary pairs -> STType.NEAR (4)
    for (let g = 1; g <= 64; g += 2) {
      this.upsertLink(`gate:${g}`, `gate:${g + 1}`, STType.NEAR, 'king_wen_pair', 0.55);
      this.upsertLink(`gate:${g + 1}`, `gate:${g}`, STType.NEAR, 'king_wen_pair', 0.55);
    }
  }

  public upsertNode(node: STNode): void {
    const existing = this.nodes.get(node.id);
    if (existing) {
      existing.weight = Math.min(3.0, Number((existing.weight + 0.08).toFixed(4)));
      existing.epoch = Math.max(existing.epoch, node.epoch);
    } else {
      this.nodes.set(node.id, { ...node });
    }
  }

  public upsertLink(
    from: string,
    to: string,
    stType: STType,
    predicate: string,
    weight: number,
    constrainedWeight?: number
  ): STLink {
    const id = `${from}|${stType}|${predicate}|${to}`;
    const existing = this.links.get(id);
    if (existing) {
      existing.weight = Math.min(2.5, Number((existing.weight + weight * 0.15).toFixed(4)));
      if (constrainedWeight !== undefined) {
        existing.constrainedWeight = Number(constrainedWeight.toFixed(4));
      }
      existing.epoch = this.epoch;
      return existing;
    }
    const link: STLink = {
      id,
      from,
      to,
      stType,
      stTypeName: ST_TYPE_NAMES[stType],
      predicate,
      weight: Number(weight.toFixed(4)),
      constrainedWeight: Number((constrainedWeight ?? weight).toFixed(4)),
      epoch: this.epoch,
    };
    this.links.set(id, link);
    return link;
  }

  /**
   * Deterministic semantic tokenizer extracting meaningful terms from conversational input.
   */
  public extractConcepts(utterance: string): string[] {
    const tokens = utterance
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .map((t) => t.replace(/^-+|-+$/g, ''))
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
    return Array.from(new Set(tokens)).slice(0, 18);
  }

  /**
   * Addresses conversational tokens into the 64-gate SpaceTime manifold.
   * Combines direct lexical match, stem/substring proximity, and deterministic structural hashing
   * onto the 6-bit Fu Xi binary hypercube so every utterance maps reproducibly to SpaceTime loci.
   */
  public addressUtteranceToGates(
    utterance: string,
    adaptiveConceptGateMemory?: Record<string, Record<number, number>>
  ): { concepts: string[]; gateStimulus: number[] } {
    const concepts = this.extractConcepts(utterance);
    const gateStimulus = new Array<number>(64).fill(0);

    for (const token of concepts) {
      let directMatches = 0;

      // 1. Direct & stem lexical matches against Black Book Gate keynotes/keywords
      for (let g = 1; g <= 64; g++) {
        const hex = HEXAGRAMS[g];
        const nameLower = hex.name.toLowerCase();
        const keynoteLower = hex.keynote.toLowerCase();
        let score = 0;

        if (hex.keywords.includes(token)) {
          score += 1.0;
        } else if (
          hex.keywords.some((kw) => kw.startsWith(token.slice(0, 4)) || token.startsWith(kw.slice(0, 4)))
        ) {
          score += 0.55;
        }
        if (nameLower.includes(token) || keynoteLower.includes(token)) {
          score += 0.7;
        }

        // Reinforce via cumulative adaptive SpaceTime memory if present
        const memWeight = adaptiveConceptGateMemory?.[token]?.[g] ?? 0;
        if (memWeight > 0) {
          score += Math.min(0.65, memWeight * 0.35);
        }

        if (score > 0) {
          directMatches++;
          gateStimulus[g - 1] += score;
        }
      }

      // 2. Deterministic Fu Xi 6-bit semantic hash fallback for novel technical concepts
      if (directMatches === 0) {
        let hash = 2166136261;
        for (let i = 0; i < token.length; i++) {
          hash ^= token.charCodeAt(i);
          hash = Math.imul(hash, 16777619);
        }
        const primaryGate = (Math.abs(hash) % 64) + 1;
        gateStimulus[primaryGate - 1] += 0.65;
        // Propagate along Fu Xi Hamming-1 neighbor (SST NEAR link)
        for (let g = 1; g <= 64; g++) {
          if (hammingDistanceHexagram(primaryGate, g) === 1) {
            gateStimulus[g - 1] += 0.14;
          }
        }
      }
    }

    // Normalize stimulus vector to [0, 1]
    const maxVal = Math.max(...gateStimulus, 0.0001);
    if (maxVal > 1.0) {
      for (let i = 0; i < 64; i++) {
        gateStimulus[i] = Number((gateStimulus[i] / maxVal).toFixed(4));
      }
    } else {
      for (let i = 0; i < 64; i++) {
        gateStimulus[i] = Number(gateStimulus[i].toFixed(4));
      }
    }

    return { concepts, gateStimulus };
  }

  /**
   * Records a conversational exchange and its constrained gate activations into the SST graph
   * using all 4 Mark Burgess STTypes (FOLLOWS, CONTAINS, EXPRESSES, NEAR).
   */
  public ingestExchange(params: {
    exchangeId: string;
    previousExchangeId: string | null;
    chapter: string;
    utterance: string;
    concepts: string[];
    activatedGates: Array<{ gate: number; resonance: number; nuclearGate: number }>;
    constrainedGateModulators: number[]; // length 64
  }): void {
    this.epoch++;
    const uttId = `utterance:${params.exchangeId}`;
    this.upsertNode({
      id: uttId,
      label: params.utterance.slice(0, 64),
      kind: 'UTTERANCE',
      chapter: params.chapter,
      gateAddress: params.activatedGates[0]?.gate,
      epoch: this.epoch,
      weight: 1.0,
    });

    // STType.FOLLOWS (1): Temporal continuity from previous turn
    if (params.previousExchangeId) {
      this.upsertLink(
        `utterance:${params.previousExchangeId}`,
        uttId,
        STType.FOLLOWS,
        'conversational_follows',
        1.0,
        1.0
      );
    }

    // STType.CONTAINS (2): Utterance contains extracted concepts
    for (const c of params.concepts.slice(0, 8)) {
      const cId = `concept:${c}`;
      this.upsertNode({
        id: cId,
        label: c,
        kind: 'CONCEPT',
        chapter: params.chapter,
        epoch: this.epoch,
        weight: 0.8,
      });
      this.upsertLink(uttId, cId, STType.CONTAINS, 'contains_concept', 0.9, 0.9);
    }

    // STType.EXPRESSES (3) & STType.NEAR (4): Utterance stimulates top gates & nuclear projections
    for (const act of params.activatedGates.slice(0, 6)) {
      const gateId = `gate:${act.gate}`;
      const mod = params.constrainedGateModulators[act.gate - 1] ?? 0.5;
      this.upsertLink(
        uttId,
        gateId,
        STType.EXPRESSES,
        'stimulates_gate',
        act.resonance,
        act.resonance * mod
      );
      this.upsertLink(
        gateId,
        `gate:${act.nuclearGate}`,
        STType.FOLLOWS,
        'nuclear_activation_step',
        act.resonance * 0.85,
        act.resonance * mod
      );
    }

    // Contextual NEAR edges between co-occurring concepts in this utterance
    const topConcepts = params.concepts.slice(0, 5);
    for (let i = 0; i < topConcepts.length; i++) {
      for (let j = i + 1; j < topConcepts.length; j++) {
        this.upsertLink(
          `concept:${topConcepts[i]}`,
          `concept:${topConcepts[j]}`,
          STType.NEAR,
          'co_occurs_with',
          0.6,
          0.6
        );
      }
    }
  }

  /**
   * Records a Synthcoin transaction node into SpaceTime with causal traceability links.
   */
  public ingestTransaction(params: {
    txId: string;
    exchangeId: string;
    actionCode: string;
    amount: number;
    status: string;
    activeNuclearGates: number[];
  }): void {
    this.epoch++;
    const txNodeId = `tx:${params.txId}`;
    this.upsertNode({
      id: txNodeId,
      label: `${params.actionCode} (${params.amount >= 0 ? '+' : ''}${params.amount}) [${params.status}]`,
      kind: 'TRANSACTION',
      chapter: 'synthcoin_accountability',
      gateAddress: params.activeNuclearGates[0],
      epoch: this.epoch,
      weight: 1.2,
    });
    if (this.nodes.has(`utterance:${params.exchangeId}`)) {
      this.upsertLink(
        `utterance:${params.exchangeId}`,
        txNodeId,
        STType.FOLLOWS,
        'accountability_consequence',
        1.0,
        1.0
      );
    }
    for (const ng of params.activeNuclearGates.slice(0, 2)) {
      this.upsertLink(txNodeId, `gate:${ng}`, STType.NEAR, 'state_transition_locus', 0.75, 0.75);
    }
  }

  /**
   * Applies tensor constraints to all SST link weights so constrained vs unconstrained pathing
   * can be measured directly.
   */
  public applyTensorConstraintWeights(gateAdmissibility: number[], stTypeScalars: Record<STTypeName, number>): void {
    for (const link of this.links.values()) {
      const fromNode = this.nodes.get(link.from);
      const toNode = this.nodes.get(link.to);
      const stScale = stTypeScalars[link.stTypeName] ?? 1.0;
      const gFrom = fromNode?.gateAddress ? gateAdmissibility[fromNode.gateAddress - 1] : 0.75;
      const gTo = toNode?.gateAddress ? gateAdmissibility[toNode.gateAddress - 1] : 0.75;
      const gateMod = (gFrom + gTo) / 2;
      link.constrainedWeight = Number(Math.max(0.02, link.weight * gateMod * stScale).toFixed(4));
    }
  }

  /**
   * Queries neighborhood around a concept, gate, or utterance in Semantic Spacetime.
   */
  public querySubgraph(query?: string, maxNodes = 48): SpaceTimeGraphSnapshot {
    const allNodes = Array.from(this.nodes.values());
    const allLinks = Array.from(this.links.values());

    let selectedIds = new Set<string>();

    if (query && query.trim().length > 0) {
      const q = query.trim().toLowerCase();
      for (const n of allNodes) {
        if (
          n.id.toLowerCase().includes(q) ||
          n.label.toLowerCase().includes(q) ||
          n.chapter.toLowerCase().includes(q)
        ) {
          selectedIds.add(n.id);
        }
      }
      // 1-hop expansion
      const seeds = Array.from(selectedIds);
      for (const l of allLinks) {
        if (seeds.includes(l.from) || seeds.includes(l.to)) {
          selectedIds.add(l.from);
          selectedIds.add(l.to);
        }
        if (selectedIds.size >= maxNodes) break;
      }
    } else {
      // Prioritize utterances, transactions, centers, and highest-weight / recent nodes
      const prioritized = [...allNodes].sort((a, b) => {
        const kindRank = (k: STNode['kind']) =>
          k === 'UTTERANCE' ? 5 : k === 'TRANSACTION' ? 4 : k === 'CENTER' ? 3 : k === 'CONCEPT' ? 2 : 1;
        const diff = kindRank(b.kind) - kindRank(a.kind);
        if (diff !== 0) return diff;
        if (b.epoch !== a.epoch) return b.epoch - a.epoch;
        return b.weight - a.weight;
      });
      for (const n of prioritized.slice(0, maxNodes)) {
        selectedIds.add(n.id);
      }
    }

    const subNodes = allNodes.filter((n) => selectedIds.has(n.id));
    const subLinks = allLinks.filter((l) => selectedIds.has(l.from) && selectedIds.has(l.to)).slice(0, 120);

    const bySTType: Record<STTypeName, number> = {
      FOLLOWS: 0,
      CONTAINS: 0,
      EXPRESSES: 0,
      NEAR: 0,
    };
    for (const l of allLinks) {
      bySTType[l.stTypeName]++;
    }

    return {
      nodes: subNodes,
      links: subLinks,
      n4lExcerpt: this.serializeN4L(subLinks.slice(0, 28)),
      stats: {
        totalNodes: allNodes.length,
        totalLinks: allLinks.length,
        bySTType,
      },
    };
  }

  /**
   * Authentic Mark Burgess N4L ("Notes for Learning") serialization of SST arrows.
   */
  public serializeN4L(linksToSerialize?: STLink[]): string {
    const list = linksToSerialize ?? Array.from(this.links.values()).slice(-30);
    const arrowGlyph: Record<STType, string> = {
      [STType.FOLLOWS]: '(follows ->)',
      [STType.CONTAINS]: '(contains ->)',
      [STType.EXPRESSES]: '(expresses ->)',
      [STType.NEAR]: '(near <->)',
    };
    const lines: string[] = [
      '- multifield_spacetime_ledger',
      '',
      ':: black_book_spacetime_relations ::',
    ];
    for (const l of list) {
      const fromLabel = this.nodes.get(l.from)?.label ?? l.from;
      const toLabel = this.nodes.get(l.to)?.label ?? l.to;
      lines.push(
        `  "${fromLabel}" ${arrowGlyph[l.stType]} [${l.predicate} | w=${l.weight.toFixed(2)}, cw=${l.constrainedWeight.toFixed(2)}] "${toLabel}"`
      );
    }
    return lines.join('\n');
  }

  /**
   * Measures constrained vs unconstrained geodesic conductance for experimental verification.
   */
  public measureConstraintImpact(): { meanRawWeight: number; meanConstrainedWeight: number; attenuationRatio: number } {
    let rawSum = 0;
    let conSum = 0;
    let count = 0;
    for (const l of this.links.values()) {
      rawSum += l.weight;
      conSum += l.constrainedWeight;
      count++;
    }
    const meanRawWeight = count > 0 ? rawSum / count : 0;
    const meanConstrainedWeight = count > 0 ? conSum / count : 0;
    return {
      meanRawWeight: Number(meanRawWeight.toFixed(4)),
      meanConstrainedWeight: Number(meanConstrainedWeight.toFixed(4)),
      attenuationRatio: Number((meanRawWeight > 0 ? meanConstrainedWeight / meanRawWeight : 1).toFixed(4)),
    };
  }
}
