export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface SequenceGroup {
  id: string;
  name: string;
  tagIds: string[];
  sequenceIds: string[];
  createdAt: number;
}

export interface Sequence {
  id: string;
  name: string;
  data: string;
  length: number;
  tagIds: string[];
  source?: string;
}

export interface AlignmentResult {
  seq1: string;
  seq2: string;
  aligned1: string;  // with gaps '-'
  aligned2: string;
  score: number;
  identity: number;  // percentage
  gaps: number;
  algorithm: string;
}

export interface PhyloNode {
  name: string;
  branchLength: number;
  children: PhyloNode[];
  x?: number;
  y?: number;
}

export interface GCContent {
  window: number;
  position: number;
  gc: number;
}
