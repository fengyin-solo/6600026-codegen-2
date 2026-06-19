<script setup lang="ts">
import { ref, computed } from 'vue';
import { useSequenceStore } from '../store/sequence';
import type { Tag, SequenceGroup } from '../types';

const store = useSequenceStore();

const activeTab = ref<'tags' | 'groups'>('tags');

const newTagName = ref('');
const newTagColor = ref('#3b82f6');

const newGroupName = ref('');
const newGroupTagIds = ref<string[]>([]);
const newGroupSeqIds = ref<string[]>([]);

const editingTagId = ref<string | null>(null);
const editingTagName = ref('');
const editingTagColor = ref('');

const editingGroupId = ref<string | null>(null);
const editingGroupName = ref('');
const editingGroupTagIds = ref<string[]>([]);
const editingGroupSeqIds = ref<string[]>([]);

const COLOR_PRESETS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#14b8a6', '#3b82f6', '#8b5cf6', '#a855f7',
  '#ec4899', '#6b7280'
];

function handleAddTag() {
  if (!newTagName.value.trim()) return;
  store.addTag(newTagName.value.trim(), newTagColor.value);
  newTagName.value = '';
  newTagColor.value = '#3b82f6';
}

function startEditTag(tag: Tag) {
  editingTagId.value = tag.id;
  editingTagName.value = tag.name;
  editingTagColor.value = tag.color;
}

function saveEditTag() {
  if (!editingTagId.value || !editingTagName.value.trim()) return;
  store.updateTag(editingTagId.value, editingTagName.value.trim(), editingTagColor.value);
  cancelEditTag();
}

function cancelEditTag() {
  editingTagId.value = null;
  editingTagName.value = '';
  editingTagColor.value = '';
}

function handleRemoveTag(tagId: string) {
  if (confirm('确定要删除此标签吗？相关序列和分组中的该标签也会被移除。')) {
    store.removeTag(tagId);
  }
}

function handleCreateGroup() {
  if (!newGroupName.value.trim()) return;
  store.createGroup(
    newGroupName.value.trim(),
    [...newGroupTagIds.value],
    [...newGroupSeqIds.value]
  );
  newGroupName.value = '';
  newGroupTagIds.value = [];
  newGroupSeqIds.value = [];
}

function startEditGroup(group: SequenceGroup) {
  editingGroupId.value = group.id;
  editingGroupName.value = group.name;
  editingGroupTagIds.value = [...group.tagIds];
  editingGroupSeqIds.value = [...group.sequenceIds];
}

function saveEditGroup() {
  if (!editingGroupId.value || !editingGroupName.value.trim()) return;
  store.updateGroup(editingGroupId.value, {
    name: editingGroupName.value.trim(),
    tagIds: [...editingGroupTagIds.value],
    sequenceIds: [...editingGroupSeqIds.value]
  });
  cancelEditGroup();
}

function cancelEditGroup() {
  editingGroupId.value = null;
  editingGroupName.value = '';
  editingGroupTagIds.value = [];
  editingGroupSeqIds.value = [];
}

function handleRemoveGroup(groupId: string) {
  if (confirm('确定要删除此分组吗？')) {
    store.removeGroup(groupId);
  }
}

function toggleSeqInNewGroup(seqId: string) {
  const idx = newGroupSeqIds.value.indexOf(seqId);
  if (idx >= 0) {
    newGroupSeqIds.value.splice(idx, 1);
  } else {
    newGroupSeqIds.value.push(seqId);
  }
}

function toggleSeqInEditGroup(seqId: string) {
  const idx = editingGroupSeqIds.value.indexOf(seqId);
  if (idx >= 0) {
    editingGroupSeqIds.value.splice(idx, 1);
  } else {
    editingGroupSeqIds.value.push(seqId);
  }
}

function toggleTagInNewGroup(tagId: string) {
  const idx = newGroupTagIds.value.indexOf(tagId);
  if (idx >= 0) {
    newGroupTagIds.value.splice(idx, 1);
  } else {
    newGroupTagIds.value.push(tagId);
  }
}

function toggleTagInEditGroup(tagId: string) {
  const idx = editingGroupTagIds.value.indexOf(tagId);
  if (idx >= 0) {
    editingGroupTagIds.value.splice(idx, 1);
  } else {
    editingGroupTagIds.value.push(tagId);
  }
}

function toggleSequenceTag(seqId: string, tagId: string) {
  const seq = store.sequences.find(s => s.id === seqId);
  if (!seq) return;
  const newTags = [...seq.tagIds];
  const idx = newTags.indexOf(tagId);
  if (idx >= 0) {
    newTags.splice(idx, 1);
  } else {
    newTags.push(tagId);
  }
  store.updateSequenceTags(seqId, newTags);
}

function handleQuickAlign(groupId: string) {
  store.applyGroupToSelection(groupId, 'both');
  store.runAlignment(store.selectedSeq1, store.selectedSeq2, store.currentAlgorithm);
}

function handleQuickTree(groupId: string) {
  store.setGroupFilter(groupId);
  store.buildTree(true);
}

function addFilteredByTag(tagId: string) {
  store.toggleTagFilter(tagId);
}

const sortedGroups = computed(() => {
  return [...store.groups].sort((a, b) => b.createdAt - a.createdAt);
});
</script>

<template>
  <div class="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
    <div class="px-4 py-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
      <h2 class="text-sm font-semibold text-gray-300">标签与分组管理</h2>
      <button
        @click="store.showGroupManager = false"
        class="text-gray-400 hover:text-gray-200 transition-colors"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <div class="flex border-b border-gray-700">
      <button
        @click="activeTab = 'tags'"
        :class="[
          'flex-1 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'tags'
            ? 'bg-gray-900 text-emerald-400 border-b-2 border-emerald-500'
            : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/50'
        ]"
      >
        标签管理
      </button>
      <button
        @click="activeTab = 'groups'"
        :class="[
          'flex-1 px-4 py-2 text-sm font-medium transition-colors',
          activeTab === 'groups'
            ? 'bg-gray-900 text-emerald-400 border-b-2 border-emerald-500'
            : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/50'
        ]"
      >
        分组管理
      </button>
    </div>

    <div class="p-4 max-h-96 overflow-y-auto">
      <div v-if="activeTab === 'tags'" class="space-y-4">
        <div class="bg-gray-900 rounded-lg p-3 space-y-2">
          <h3 class="text-xs font-semibold text-gray-400 mb-2">添加新标签</h3>
          <div class="flex items-center gap-2">
            <input
              v-model="newTagName"
              type="text"
              placeholder="标签名称"
              class="flex-1 px-3 py-1.5 bg-gray-800 border border-gray-600 rounded text-gray-100 text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500"
            />
            <div class="flex items-center gap-1">
              <input
                v-model="newTagColor"
                type="color"
                class="w-8 h-8 bg-gray-800 border border-gray-600 rounded cursor-pointer"
              />
              <div class="flex gap-0.5">
                <button
                  v-for="color in COLOR_PRESETS.slice(0, 5)"
                  :key="color"
                  @click="newTagColor = color"
                  :style="{ backgroundColor: color }"
                  class="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110"
                  :class="newTagColor === color ? 'border-white' : 'border-transparent'"
                />
              </div>
            </div>
            <button
              @click="handleAddTag"
              :disabled="!newTagName.trim()"
              class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm rounded transition-colors"
            >
              添加
            </button>
          </div>
        </div>

        <div class="space-y-2">
          <h3 class="text-xs font-semibold text-gray-400">现有标签 ({{ store.tags.length }})</h3>
          <div v-if="store.tags.length === 0" class="text-center py-6 text-gray-500 text-sm">
            暂无标签，添加一个开始分类吧
          </div>
          <div v-else class="space-y-2">
            <div
              v-for="tag in store.tags"
              :key="tag.id"
              class="bg-gray-900 rounded-lg p-3"
            >
              <div v-if="editingTagId !== tag.id" class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span
                    class="w-4 h-4 rounded-full"
                    :style="{ backgroundColor: tag.color }"
                  />
                  <span class="text-sm text-gray-200">{{ tag.name }}</span>
                  <span class="text-xs text-gray-500">
                    ({{ store.sequences.filter(s => s.tagIds.includes(tag.id)).length }} 条序列)
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    @click="addFilteredByTag(tag.id)"
                    :class="[
                      'text-xs px-2 py-1 rounded transition-colors',
                      store.selectedTagFilter.includes(tag.id)
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    ]"
                  >
                    {{ store.selectedTagFilter.includes(tag.id) ? '已筛选' : '筛选' }}
                  </button>
                  <button
                    @click="startEditTag(tag)"
                    class="text-xs text-blue-400 hover:text-blue-300"
                  >
                    编辑
                  </button>
                  <button
                    @click="handleRemoveTag(tag.id)"
                    class="text-xs text-red-400 hover:text-red-300"
                  >
                    删除
                  </button>
                </div>
              </div>
              <div v-else class="space-y-2">
                <div class="flex items-center gap-2">
                  <input
                    v-model="editingTagName"
                    type="text"
                    class="flex-1 px-3 py-1.5 bg-gray-800 border border-gray-600 rounded text-gray-100 text-sm focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    v-model="editingTagColor"
                    type="color"
                    class="w-8 h-8 bg-gray-800 border border-gray-600 rounded cursor-pointer"
                  />
                  <button
                    @click="saveEditTag"
                    class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded transition-colors"
                  >
                    保存
                  </button>
                  <button
                    @click="cancelEditTag"
                    class="px-3 py-1.5 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded transition-colors"
                  >
                    取消
                  </button>
                </div>
                <div class="flex gap-1">
                  <button
                    v-for="color in COLOR_PRESETS"
                    :key="color"
                    @click="editingTagColor = color"
                    :style="{ backgroundColor: color }"
                    class="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110"
                    :class="editingTagColor === color ? 'border-white' : 'border-transparent'"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-gray-900 rounded-lg p-3">
          <h3 class="text-xs font-semibold text-gray-400 mb-2">序列标签分配</h3>
          <div class="space-y-2 max-h-48 overflow-y-auto">
            <div
              v-for="seq in store.sequences"
              :key="seq.id"
              class="flex items-center gap-2 py-1.5 border-b border-gray-700 last:border-0"
            >
              <span class="text-xs text-gray-300 w-28 truncate">{{ seq.name }}</span>
              <div class="flex-1 flex flex-wrap gap-1">
                <button
                  v-for="tag in store.tags"
                  :key="tag.id"
                  @click="toggleSequenceTag(seq.id, tag.id)"
                  :style="{ backgroundColor: seq.tagIds.includes(tag.id) ? tag.color : 'transparent' }"
                  :class="[
                    'text-xs px-2 py-0.5 rounded border transition-colors',
                    seq.tagIds.includes(tag.id)
                      ? 'border-transparent text-white'
                      : 'border-gray-600 text-gray-400 hover:border-gray-500'
                  ]"
                >
                  {{ tag.name }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="space-y-4">
        <div class="bg-gray-900 rounded-lg p-3 space-y-3">
          <h3 class="text-xs font-semibold text-gray-400 mb-2">创建新分组</h3>
          <div class="flex items-center gap-2">
            <input
              v-model="newGroupName"
              type="text"
              placeholder="分组名称"
              class="flex-1 px-3 py-1.5 bg-gray-800 border border-gray-600 rounded text-gray-100 text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              @click="handleCreateGroup"
              :disabled="!newGroupName.trim()"
              class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm rounded transition-colors"
            >
              创建
            </button>
          </div>
          <div>
            <label class="block text-xs text-gray-500 mb-1">按标签选择序列</label>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="tag in store.tags"
                :key="tag.id"
                @click="toggleTagInNewGroup(tag.id)"
                :style="{ backgroundColor: newGroupTagIds.includes(tag.id) ? tag.color : 'transparent' }"
                :class="[
                  'text-xs px-2 py-0.5 rounded border transition-colors',
                  newGroupTagIds.includes(tag.id)
                    ? 'border-transparent text-white'
                    : 'border-gray-600 text-gray-400 hover:border-gray-500'
                ]"
              >
                {{ tag.name }}
              </button>
            </div>
          </div>
          <div>
            <label class="block text-xs text-gray-500 mb-1">选择序列</label>
            <div class="grid grid-cols-2 gap-1 max-h-24 overflow-y-auto">
              <label
                v-for="seq in store.sequences"
                :key="seq.id"
                class="flex items-center gap-2 text-xs text-gray-300 cursor-pointer hover:text-gray-200"
              >
                <input
                  type="checkbox"
                  :checked="newGroupSeqIds.includes(seq.id)"
                  @change="toggleSeqInNewGroup(seq.id)"
                  class="accent-emerald-500"
                />
                <span class="truncate">{{ seq.name }}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <h3 class="text-xs font-semibold text-gray-400">现有分组 ({{ store.groups.length }})</h3>
          <div v-if="store.groups.length === 0" class="text-center py-6 text-gray-500 text-sm">
            暂无分组，创建一个开始快速复用吧
          </div>
          <div v-else class="space-y-2">
            <div
              v-for="group in sortedGroups"
              :key="group.id"
              class="bg-gray-900 rounded-lg p-3"
            >
              <div v-if="editingGroupId !== group.id">
                <div class="flex items-center justify-between mb-2">
                  <div>
                    <span class="text-sm font-medium text-gray-200">{{ group.name }}</span>
                    <span class="text-xs text-gray-500 ml-2">
                      ({{ group.sequenceIds.length }} 条序列)
                    </span>
                  </div>
                  <div class="flex items-center gap-1">
                    <button
                      @click="handleQuickAlign(group.id)"
                      :disabled="group.sequenceIds.length < 2"
                      class="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded transition-colors"
                    >
                      快速比对
                    </button>
                    <button
                      @click="handleQuickTree(group.id)"
                      :disabled="group.sequenceIds.length < 2"
                      class="text-xs px-2 py-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded transition-colors"
                    >
                      构建进化树
                    </button>
                    <button
                      @click="store.setGroupFilter(group.id); store.showGroupManager = false;"
                      :class="[
                        'text-xs px-2 py-1 rounded transition-colors',
                        store.selectedGroupFilter === group.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      ]"
                    >
                      筛选
                    </button>
                    <button
                      @click="startEditGroup(group)"
                      class="text-xs text-blue-400 hover:text-blue-300 px-2"
                    >
                      编辑
                    </button>
                    <button
                      @click="handleRemoveGroup(group.id)"
                      class="text-xs text-red-400 hover:text-red-300"
                    >
                      删除
                    </button>
                  </div>
                </div>
                <div class="flex flex-wrap gap-1 mb-2">
                  <span
                    v-for="tagId in group.tagIds"
                    :key="tagId"
                    :style="{ backgroundColor: store.getTagById(tagId)?.color || '#6b7280' }"
                    class="text-xs px-2 py-0.5 rounded text-white"
                  >
                    {{ store.getTagById(tagId)?.name || '未知' }}
                  </span>
                </div>
                <div class="flex flex-wrap gap-1">
                  <span
                    v-for="seqId in group.sequenceIds"
                    :key="seqId"
                    class="text-xs px-2 py-0.5 rounded bg-gray-700 text-gray-300"
                  >
                    {{ store.sequences.find(s => s.id === seqId)?.name || seqId }}
                  </span>
                </div>
              </div>
              <div v-else class="space-y-3">
                <div class="flex items-center gap-2">
                  <input
                    v-model="editingGroupName"
                    type="text"
                    class="flex-1 px-3 py-1.5 bg-gray-800 border border-gray-600 rounded text-gray-100 text-sm focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    @click="saveEditGroup"
                    class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded transition-colors"
                  >
                    保存
                  </button>
                  <button
                    @click="cancelEditGroup"
                    class="px-3 py-1.5 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded transition-colors"
                  >
                    取消
                  </button>
                </div>
                <div>
                  <label class="block text-xs text-gray-500 mb-1">关联标签</label>
                  <div class="flex flex-wrap gap-1">
                    <button
                      v-for="tag in store.tags"
                      :key="tag.id"
                      @click="toggleTagInEditGroup(tag.id)"
                      :style="{ backgroundColor: editingGroupTagIds.includes(tag.id) ? tag.color : 'transparent' }"
                      :class="[
                        'text-xs px-2 py-0.5 rounded border transition-colors',
                        editingGroupTagIds.includes(tag.id)
                          ? 'border-transparent text-white'
                          : 'border-gray-600 text-gray-400 hover:border-gray-500'
                      ]"
                    >
                      {{ tag.name }}
                    </button>
                  </div>
                </div>
                <div>
                  <label class="block text-xs text-gray-500 mb-1">包含序列</label>
                  <div class="grid grid-cols-2 gap-1 max-h-24 overflow-y-auto">
                    <label
                      v-for="seq in store.sequences"
                      :key="seq.id"
                      class="flex items-center gap-2 text-xs text-gray-300 cursor-pointer hover:text-gray-200"
                    >
                      <input
                        type="checkbox"
                        :checked="editingGroupSeqIds.includes(seq.id)"
                        @change="toggleSeqInEditGroup(seq.id)"
                        class="accent-emerald-500"
                      />
                      <span class="truncate">{{ seq.name }}</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
