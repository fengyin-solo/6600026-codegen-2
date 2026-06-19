import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Sequence, AlignmentResult, GCContent, PhyloNode, Tag, SequenceGroup } from '../types';
import {
  needlemanWunsch,
  smithWaterman,
  calculateGCContent,
  calculateDistanceMatrix,
  buildNJTree,
  MOCK_SEQUENCES,
  MOCK_TAGS,
  MOCK_GROUPS
} from '../utils/alignment';

export const useSequenceStore = defineStore('sequence', () => {
  const sequences = ref<Sequence[]>([]);
  const alignmentResult = ref<AlignmentResult | null>(null);
  const currentAlgorithm = ref<'nw' | 'sw'>('nw');
  const gcData = ref<GCContent[]>([]);
  const phyloTree = ref<PhyloNode | null>(null);
  const selectedSeq1 = ref<string>('');
  const selectedSeq2 = ref<string>('');
  const tags = ref<Tag[]>([]);
  const groups = ref<SequenceGroup[]>([]);
  const selectedTagFilter = ref<string[]>([]);
  const selectedGroupFilter = ref<string>('');
  const showGroupManager = ref(false);

  const alignmentIdentity = computed(() => {
    return alignmentResult.value ? alignmentResult.value.identity : 0;
  });

  const alignmentScore = computed(() => {
    return alignmentResult.value ? alignmentResult.value.score : 0;
  });

  const filteredSequences = computed(() => {
    let result = sequences.value;

    if (selectedGroupFilter.value) {
      const group = groups.value.find(g => g.id === selectedGroupFilter.value);
      if (group) {
        result = result.filter(s => group.sequenceIds.includes(s.id));
      }
    }

    if (selectedTagFilter.value.length > 0) {
      result = result.filter(s =>
        s.tagIds.some(tagId => selectedTagFilter.value.includes(tagId))
      );
    }

    return result;
  });

  const sequencesByTag = computed(() => {
    const map: Record<string, Sequence[]> = {};
    for (const tag of tags.value) {
      map[tag.id] = sequences.value.filter(s => s.tagIds.includes(tag.id));
    }
    map['untagged'] = sequences.value.filter(s => s.tagIds.length === 0);
    return map;
  });

  function addSequence(id: string, name: string, data: string, tagIds: string[] = [], source?: string) {
    sequences.value.push({
      id,
      name,
      data: data.toUpperCase().replace(/[^ACGT]/g, ''),
      length: data.length,
      tagIds,
      source
    });
  }

  function updateSequenceTags(seqId: string, tagIds: string[]) {
    const seq = sequences.value.find(s => s.id === seqId);
    if (seq) {
      seq.tagIds = tagIds;
    }
  }

  function addTag(name: string, color: string) {
    const id = 'tag-' + Date.now();
    tags.value.push({ id, name, color });
    return id;
  }

  function removeTag(tagId: string) {
    tags.value = tags.value.filter(t => t.id !== tagId);
    for (const seq of sequences.value) {
      seq.tagIds = seq.tagIds.filter(tid => tid !== tagId);
    }
    for (const group of groups.value) {
      group.tagIds = group.tagIds.filter(tid => tid !== tagId);
    }
  }

  function updateTag(tagId: string, name: string, color: string) {
    const tag = tags.value.find(t => t.id === tagId);
    if (tag) {
      tag.name = name;
      tag.color = color;
    }
  }

  function getTagById(tagId: string): Tag | undefined {
    return tags.value.find(t => t.id === tagId);
  }

  function createGroup(name: string, tagIds: string[] = [], sequenceIds: string[] = []) {
    const id = 'group-' + Date.now();
    const group: SequenceGroup = {
      id,
      name,
      tagIds,
      sequenceIds,
      createdAt: Date.now()
    };
    groups.value.push(group);
    return group;
  }

  function removeGroup(groupId: string) {
    groups.value = groups.value.filter(g => g.id !== groupId);
    if (selectedGroupFilter.value === groupId) {
      selectedGroupFilter.value = '';
    }
  }

  function updateGroup(groupId: string, updates: Partial<SequenceGroup>) {
    const group = groups.value.find(g => g.id === groupId);
    if (group) {
      Object.assign(group, updates);
    }
  }

  function getGroupSequences(groupId: string): Sequence[] {
    const group = groups.value.find(g => g.id === groupId);
    if (!group) return [];
    return sequences.value.filter(s => group.sequenceIds.includes(s.id));
  }

  function addSequencesToGroup(groupId: string, seqIds: string[]) {
    const group = groups.value.find(g => g.id === groupId);
    if (group) {
      for (const seqId of seqIds) {
        if (!group.sequenceIds.includes(seqId)) {
          group.sequenceIds.push(seqId);
        }
      }
    }
  }

  function removeSequencesFromGroup(groupId: string, seqIds: string[]) {
    const group = groups.value.find(g => g.id === groupId);
    if (group) {
      group.sequenceIds = group.sequenceIds.filter(id => !seqIds.includes(id));
    }
  }

  function applyGroupToSelection(groupId: string, target: 'seq1' | 'seq2' | 'both' | 'tree' | 'gc') {
    const groupSeqs = getGroupSequences(groupId);
    if (groupSeqs.length === 0) return;

    if (target === 'seq1' || target === 'both') {
      selectedSeq1.value = groupSeqs[0].id;
    }
    if (target === 'seq2' || target === 'both') {
      if (groupSeqs.length > 1) {
        selectedSeq2.value = groupSeqs[1].id;
      } else if (selectedSeq1.value !== groupSeqs[0].id) {
        selectedSeq2.value = groupSeqs[0].id;
      }
    }
  }

  function toggleTagFilter(tagId: string) {
    const idx = selectedTagFilter.value.indexOf(tagId);
    if (idx >= 0) {
      selectedTagFilter.value.splice(idx, 1);
    } else {
      selectedTagFilter.value.push(tagId);
    }
  }

  function clearTagFilter() {
    selectedTagFilter.value = [];
  }

  function setGroupFilter(groupId: string) {
    selectedGroupFilter.value = groupId;
  }

  function clearGroupFilter() {
    selectedGroupFilter.value = '';
  }

  function removeSequence(id: string) {
    sequences.value = sequences.value.filter(s => s.id !== id);
  }

  function runAlignment(seq1Id: string, seq2Id: string, algorithm: 'nw' | 'sw') {
    const s1 = sequences.value.find(s => s.id === seq1Id);
    const s2 = sequences.value.find(s => s.id === seq2Id);

    if (!s1 || !s2) return;

    currentAlgorithm.value = algorithm;

    if (algorithm === 'nw') {
      alignmentResult.value = needlemanWunsch(s1.data, s2.data);
    } else {
      alignmentResult.value = smithWaterman(s1.data, s2.data);
    }
  }

  function loadMockSequences() {
    sequences.value = [];
    tags.value = [];
    groups.value = [];

    for (const mock of MOCK_TAGS) {
      tags.value.push({ ...mock });
    }

    for (const mock of MOCK_SEQUENCES) {
      addSequence(mock.id, mock.name, mock.data, mock.tagIds || [], mock.source);
    }

    for (const mock of MOCK_GROUPS) {
      groups.value.push({ ...mock });
    }

    selectedSeq1.value = MOCK_SEQUENCES[0].id;
    selectedSeq2.value = MOCK_SEQUENCES[1].id;
  }

  function buildTree(useFiltered: boolean = false) {
    const targetSeqs = useFiltered && filteredSequences.value.length >= 2
      ? filteredSequences.value
      : sequences.value;

    if (targetSeqs.length < 2) return;

    const seqData = targetSeqs.map(s => ({ name: s.name, data: s.data }));
    const distMatrix = calculateDistanceMatrix(seqData);
    const names = targetSeqs.map(s => s.name);
    phyloTree.value = buildNJTree(distMatrix, names);
  }

  function analyzeGC(seqId: string, windowSize: number) {
    const seq = sequences.value.find(s => s.id === seqId);
    if (!seq) return;
    gcData.value = calculateGCContent(seq.data, windowSize);
  }

  return {
    sequences,
    alignmentResult,
    currentAlgorithm,
    gcData,
    phyloTree,
    selectedSeq1,
    selectedSeq2,
    tags,
    groups,
    selectedTagFilter,
    selectedGroupFilter,
    showGroupManager,
    filteredSequences,
    sequencesByTag,
    alignmentIdentity,
    alignmentScore,
    addSequence,
    removeSequence,
    updateSequenceTags,
    runAlignment,
    loadMockSequences,
    buildTree,
    analyzeGC,
    addTag,
    removeTag,
    updateTag,
    getTagById,
    createGroup,
    removeGroup,
    updateGroup,
    getGroupSequences,
    addSequencesToGroup,
    removeSequencesFromGroup,
    applyGroupToSelection,
    toggleTagFilter,
    clearTagFilter,
    setGroupFilter,
    clearGroupFilter
  };
});
