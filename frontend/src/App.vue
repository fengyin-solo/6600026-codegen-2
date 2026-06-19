<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useSequenceStore } from './store/sequence';
import AlignmentView from './components/AlignmentView.vue';
import PhyloTree from './components/PhyloTree.vue';
import GCChart from './components/GCChart.vue';
import SequenceGroupManager from './components/SequenceGroupManager.vue';

const store = useSequenceStore();
const gcSeqId = ref('');
const gcWindowSize = ref(50);
const newSeqName = ref('');
const newSeqData = ref('');
const newSeqSource = ref('');
const newSeqTagIds = ref<string[]>([]);
const isBuildingTree = ref(false);
const useFilteredForTree = ref(false);

onMounted(() => {
  store.loadMockSequences();
  if (store.sequences.length > 0) {
    gcSeqId.value = store.sequences[0].id;
  }
});

watch(() => store.sequences, () => {
  if (store.sequences.length > 0 && !gcSeqId.value) {
    gcSeqId.value = store.sequences[0].id;
  }
}, { deep: true });

function handleRunAlignment() {
  if (!store.selectedSeq1 || !store.selectedSeq2) return;
  if (store.selectedSeq1 === store.selectedSeq2) {
    alert('请选择两个不同的序列');
    return;
  }
  store.runAlignment(store.selectedSeq1, store.selectedSeq2, store.currentAlgorithm);
}

function handleAnalyzeGC() {
  if (!gcSeqId.value) return;
  store.analyzeGC(gcSeqId.value, gcWindowSize.value);
}

function handleBuildTree() {
  const targetSeqs = useFilteredForTree.value ? store.filteredSequences : store.sequences;
  if (targetSeqs.length < 2) {
    alert('至少需要2条序列');
    return;
  }
  isBuildingTree.value = true;
  setTimeout(() => {
    store.buildTree(useFilteredForTree.value);
    isBuildingTree.value = false;
  }, 100);
}

function handleAddSequence() {
  if (!newSeqName.value.trim() || !newSeqData.value.trim()) return;
  const id = 'custom-' + Date.now();
  store.addSequence(
    id,
    newSeqName.value.trim(),
    newSeqData.value.trim(),
    [...newSeqTagIds.value],
    newSeqSource.value.trim() || undefined
  );
  newSeqName.value = '';
  newSeqData.value = '';
  newSeqSource.value = '';
  newSeqTagIds.value = [];
}

function handleLoadMock() {
  store.loadMockSequences();
  gcSeqId.value = store.sequences[0]?.id || '';
  store.clearTagFilter();
  store.clearGroupFilter();
  useFilteredForTree.value = false;
}

function toggleNewSeqTag(tagId: string) {
  const idx = newSeqTagIds.value.indexOf(tagId);
  if (idx >= 0) {
    newSeqTagIds.value.splice(idx, 1);
  } else {
    newSeqTagIds.value.push(tagId);
  }
}

function applyGroupToAlign(groupId: string) {
  store.applyGroupToSelection(groupId, 'both');
  handleRunAlignment();
}
</script>

<template>
  <div class="min-h-screen bg-gray-900 text-gray-100">
    <!-- Header -->
    <header class="px-6 py-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
          <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
          </svg>
        </div>
        <h1 class="text-lg font-bold">基因序列比对与进化树可视化</h1>
      </div>
      <div class="flex items-center gap-2">
        <button
          @click="store.showGroupManager = !store.showGroupManager"
          :class="[
            'px-3 py-1.5 text-sm rounded transition-colors flex items-center gap-1.5',
            store.showGroupManager
              ? 'bg-cyan-600 hover:bg-cyan-700 text-white'
              : 'bg-gray-700 hover:bg-gray-600 text-gray-200 border border-gray-600'
          ]"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
          标签与分组
        </button>
        <button
          @click="handleLoadMock"
          class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded transition-colors"
        >
          加载示例序列
        </button>
      </div>
    </header>

    <div class="p-4 space-y-4">
      <SequenceGroupManager v-if="store.showGroupManager" />

      <!-- Filter Bar -->
      <section
        v-if="store.tags.length > 0 || store.groups.length > 0"
        class="bg-gray-800 rounded-lg border border-gray-700 p-3"
      >
        <div class="flex flex-wrap items-center gap-4">
          <div class="flex items-center gap-2">
            <span class="text-xs text-gray-400 font-medium">标签筛选:</span>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="tag in store.tags"
                :key="tag.id"
                @click="store.toggleTagFilter(tag.id)"
                :style="{ backgroundColor: store.selectedTagFilter.includes(tag.id) ? tag.color : 'transparent' }"
                :class="[
                  'text-xs px-2 py-0.5 rounded border transition-all',
                  store.selectedTagFilter.includes(tag.id)
                    ? 'border-transparent text-white'
                    : 'border-gray-600 text-gray-400 hover:border-gray-500'
                ]"
              >
                {{ tag.name }}
              </button>
            </div>
            <button
              v-if="store.selectedTagFilter.length > 0"
              @click="store.clearTagFilter()"
              class="text-xs text-gray-400 hover:text-gray-200"
            >
              清除
            </button>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs text-gray-400 font-medium">分组筛选:</span>
            <select
              v-model="store.selectedGroupFilter"
              @change="store.setGroupFilter(store.selectedGroupFilter)"
              class="px-2 py-1 bg-gray-900 border border-gray-600 rounded text-gray-100 text-xs focus:outline-none focus:border-emerald-500"
            >
              <option value="">全部序列</option>
              <option v-for="group in store.groups" :key="group.id" :value="group.id">
                {{ group.name }} ({{ group.sequenceIds.length }})
              </option>
            </select>
            <button
              v-if="store.selectedGroupFilter"
              @click="store.clearGroupFilter()"
              class="text-xs text-gray-400 hover:text-gray-200"
            >
              清除
            </button>
          </div>
          <div class="ml-auto text-xs text-gray-500">
            显示 {{ store.filteredSequences.length }} / {{ store.sequences.length }} 条序列
          </div>
        </div>
      </section>

      <!-- Sequence List Panel -->
      <section class="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <div class="px-4 py-2 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
          <h2 class="text-sm font-semibold text-gray-300">序列列表</h2>
          <span class="text-xs text-gray-500">
            {{ store.filteredSequences.length }} / {{ store.sequences.length }} 条序列
          </span>
        </div>

        <!-- Add sequence form -->
        <div class="px-4 py-3 bg-gray-850 border-b border-gray-700 space-y-2" style="background-color: #1a2234;">
          <div class="flex items-center gap-2">
            <input
              v-model="newSeqName"
              type="text"
              placeholder="序列名称"
              class="px-3 py-1.5 bg-gray-900 border border-gray-600 rounded text-gray-100 text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500 w-48"
            />
            <input
              v-model="newSeqSource"
              type="text"
              placeholder="样本来源 (可选)"
              class="px-3 py-1.5 bg-gray-900 border border-gray-600 rounded text-gray-100 text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500 w-56"
            />
            <input
              v-model="newSeqData"
              type="text"
              placeholder="序列数据 (ACGT...)"
              class="flex-1 px-3 py-1.5 bg-gray-900 border border-gray-600 rounded text-gray-100 text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono"
            />
            <button
              @click="handleAddSequence"
              class="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm rounded transition-colors border border-gray-600"
            >
              添加
            </button>
          </div>
          <div v-if="store.tags.length > 0" class="flex items-center gap-2">
            <span class="text-xs text-gray-500 w-20">选择标签:</span>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="tag in store.tags"
                :key="tag.id"
                @click="toggleNewSeqTag(tag.id)"
                :style="{ backgroundColor: newSeqTagIds.includes(tag.id) ? tag.color : 'transparent' }"
                :class="[
                  'text-xs px-2 py-0.5 rounded border transition-colors',
                  newSeqTagIds.includes(tag.id)
                    ? 'border-transparent text-white'
                    : 'border-gray-600 text-gray-400 hover:border-gray-500'
                ]"
              >
                {{ tag.name }}
              </button>
            </div>
          </div>
        </div>

        <!-- Sequence table -->
        <div class="max-h-56 overflow-auto">
          <table class="w-full text-sm">
            <thead class="bg-gray-800 sticky top-0">
              <tr class="text-gray-400 text-left">
                <th class="px-4 py-1.5 font-medium">ID</th>
                <th class="px-4 py-1.5 font-medium">名称</th>
                <th class="px-4 py-1.5 font-medium">来源</th>
                <th class="px-4 py-1.5 font-medium">标签</th>
                <th class="px-4 py-1.5 font-medium w-20">长度</th>
                <th class="px-4 py-1.5 font-medium w-16">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="seq in store.filteredSequences" :key="seq.id" class="border-t border-gray-700 hover:bg-gray-800/50">
                <td class="px-4 py-1.5 text-cyan-400 font-mono text-xs">{{ seq.id }}</td>
                <td class="px-4 py-1.5 text-gray-200">{{ seq.name }}</td>
                <td class="px-4 py-1.5 text-gray-400 text-xs max-w-xs truncate" :title="seq.source">{{ seq.source || '-' }}</td>
                <td class="px-4 py-1.5">
                  <div class="flex flex-wrap gap-0.5">
                    <span
                      v-for="tagId in seq.tagIds"
                      :key="tagId"
                      :style="{ backgroundColor: store.getTagById(tagId)?.color || '#6b7280' }"
                      class="text-xs px-1.5 py-0.5 rounded text-white"
                    >
                      {{ store.getTagById(tagId)?.name || '?' }}
                    </span>
                    <span v-if="seq.tagIds.length === 0" class="text-xs text-gray-500">-</span>
                  </div>
                </td>
                <td class="px-4 py-1.5 text-gray-400">{{ seq.data.length }} bp</td>
                <td class="px-4 py-1.5">
                  <button
                    @click="store.removeSequence(seq.id)"
                    class="text-red-400 hover:text-red-300 text-xs"
                  >
                    删除
                  </button>
                </td>
              </tr>
              <tr v-if="store.filteredSequences.length === 0">
                <td colspan="6" class="px-4 py-6 text-center text-gray-500 text-sm">
                  {{ store.sequences.length === 0 ? '暂无序列 — 点击"加载示例序列"添加' : '没有符合筛选条件的序列' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Middle Row: Alignment + GC Content -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <!-- Alignment Section -->
        <section class="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          <div class="px-4 py-2 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
            <h2 class="text-sm font-semibold text-gray-300">序列比对</h2>
            <div v-if="store.groups.length > 0" class="flex items-center gap-2">
              <span class="text-xs text-gray-500">快速应用分组:</span>
              <select
                @change="(e) => { const v = (e.target as HTMLSelectElement).value; if (v) { store.applyGroupToSelection(v, 'both'); (e.target as HTMLSelectElement).value = ''; } }"
                class="px-2 py-1 bg-gray-900 border border-gray-600 rounded text-gray-100 text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="">选择分组...</option>
                <option v-for="group in store.groups" :key="group.id" :value="group.id" :disabled="group.sequenceIds.length < 2">
                  {{ group.name }} ({{ group.sequenceIds.length }})
                </option>
              </select>
            </div>
          </div>
          <div class="p-4 space-y-3">
            <!-- Controls -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs text-gray-400 mb-1">序列 1</label>
                <select
                  v-model="store.selectedSeq1"
                  class="w-full px-3 py-1.5 bg-gray-900 border border-gray-600 rounded text-gray-100 text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="" disabled>选择序列</option>
                  <optgroup v-for="group in store.groups" :key="group.id" :label="group.name">
                    <option v-for="seqId in group.sequenceIds" :key="seqId" :value="seqId">
                      {{ store.sequences.find(s => s.id === seqId)?.name || seqId }}
                    </option>
                  </optgroup>
                  <optgroup label="全部序列">
                    <option v-for="seq in store.sequences" :key="seq.id" :value="seq.id">
                      {{ seq.name }}
                    </option>
                  </optgroup>
                </select>
              </div>
              <div>
                <label class="block text-xs text-gray-400 mb-1">序列 2</label>
                <select
                  v-model="store.selectedSeq2"
                  class="w-full px-3 py-1.5 bg-gray-900 border border-gray-600 rounded text-gray-100 text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="" disabled>选择序列</option>
                  <optgroup v-for="group in store.groups" :key="group.id" :label="group.name">
                    <option v-for="seqId in group.sequenceIds" :key="seqId" :value="seqId">
                      {{ store.sequences.find(s => s.id === seqId)?.name || seqId }}
                    </option>
                  </optgroup>
                  <optgroup label="全部序列">
                    <option v-for="seq in store.sequences" :key="seq.id" :value="seq.id">
                      {{ seq.name }}
                    </option>
                  </optgroup>
                </select>
              </div>
            </div>

            <div class="flex items-center gap-4">
              <label class="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" v-model="store.currentAlgorithm" value="nw" class="accent-emerald-500" />
                <span class="text-gray-300">Needleman-Wunsch (全局)</span>
              </label>
              <label class="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" v-model="store.currentAlgorithm" value="sw" class="accent-emerald-500" />
                <span class="text-gray-300">Smith-Waterman (局部)</span>
              </label>
              <button
                @click="handleRunAlignment"
                class="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded transition-colors ml-auto"
              >
                运行比对
              </button>
            </div>

            <!-- Alignment Result -->
            <AlignmentView :result="store.alignmentResult" />
          </div>
        </section>

        <!-- GC Content Section -->
        <section class="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
          <div class="px-4 py-2 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
            <h2 class="text-sm font-semibold text-gray-300">GC含量分析</h2>
            <div v-if="store.groups.length > 0" class="flex items-center gap-2">
              <span class="text-xs text-gray-500">快速选择:</span>
              <select
                @change="(e) => { const v = (e.target as HTMLSelectElement).value; if (v) { const seqs = store.getGroupSequences(v); if (seqs.length > 0) { gcSeqId = seqs[0].id; handleAnalyzeGC(); } (e.target as HTMLSelectElement).value = ''; } }"
                class="px-2 py-1 bg-gray-900 border border-gray-600 rounded text-gray-100 text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="">选择分组...</option>
                <option v-for="group in store.groups" :key="group.id" :value="group.id" :disabled="group.sequenceIds.length < 1">
                  {{ group.name }} ({{ group.sequenceIds.length }})
                </option>
              </select>
            </div>
          </div>
          <div class="p-4 space-y-3">
            <div class="flex items-center gap-3">
              <div class="flex-1">
                <label class="block text-xs text-gray-400 mb-1">选择序列</label>
                <select
                  v-model="gcSeqId"
                  class="w-full px-3 py-1.5 bg-gray-900 border border-gray-600 rounded text-gray-100 text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="" disabled>选择序列</option>
                  <optgroup v-for="group in store.groups" :key="group.id" :label="group.name">
                    <option v-for="seqId in group.sequenceIds" :key="seqId" :value="seqId">
                      {{ store.sequences.find(s => s.id === seqId)?.name || seqId }}
                    </option>
                  </optgroup>
                  <optgroup label="全部序列">
                    <option v-for="seq in store.sequences" :key="seq.id" :value="seq.id">
                      {{ seq.name }}
                    </option>
                  </optgroup>
                </select>
              </div>
              <div class="flex-1">
                <label class="block text-xs text-gray-400 mb-1">
                  窗口大小: <span class="text-cyan-400">{{ gcWindowSize }}</span> bp
                </label>
                <input
                  v-model.number="gcWindowSize"
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  class="w-full accent-emerald-500"
                />
              </div>
              <button
                @click="handleAnalyzeGC"
                class="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded transition-colors self-end"
              >
                分析
              </button>
            </div>

            <!-- GC Chart -->
            <GCChart :data="store.gcData" />
          </div>
        </section>
      </div>

      <!-- Phylogenetic Tree Section -->
      <section class="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <div class="px-4 py-2 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <h2 class="text-sm font-semibold text-gray-300">系统发育树</h2>
            <label class="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
              <input
                type="checkbox"
                v-model="useFilteredForTree"
                class="accent-purple-500"
              />
              <span>仅使用筛选序列</span>
              <span v-if="useFilteredForTree" class="text-purple-400">
                ({{ store.filteredSequences.length }} 条)
              </span>
            </label>
          </div>
          <div class="flex items-center gap-2">
            <div v-if="store.groups.length > 0">
              <select
                @change="(e) => { const v = (e.target as HTMLSelectElement).value; if (v) { store.setGroupFilter(v); useFilteredForTree = true; handleBuildTree(); (e.target as HTMLSelectElement).value = ''; } }"
                class="px-2 py-1 bg-gray-900 border border-gray-600 rounded text-gray-100 text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="">从分组构建...</option>
                <option v-for="group in store.groups" :key="group.id" :value="group.id" :disabled="group.sequenceIds.length < 2">
                  {{ group.name }} ({{ group.sequenceIds.length }})
                </option>
              </select>
            </div>
            <button
              @click="handleBuildTree"
              :disabled="isBuildingTree || (useFilteredForTree ? store.filteredSequences.length : store.sequences.length) < 2"
              class="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {{ isBuildingTree ? '构建中...' : '构建进化树' }}
            </button>
          </div>
        </div>
        <div class="p-4">
          <PhyloTree :tree="store.phyloTree" />
        </div>
      </section>
    </div>
  </div>
</template>
