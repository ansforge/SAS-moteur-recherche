<template>
  <div class="hero-banner-search">
    <div
      :class="[
        { inputs: source === 'homepage' },
        { 'd-flex': source !== 'homepage' },
      ]"
    >
      <SearchComboboxSpeciality
        ref="comboboxJob"
        :source="source"
        @confirmed-input="search"
      />

      <SearchComboboxLocation
        ref="comboboxLocation"
        :source="source"
        @confirmed-input="search"
      />
    </div>

    <div class="btn-wrapper">
      <button
        id="btn-search"
        :class="[
          { 'btn-highlight': source === 'homepage' },
          { 'btn-search': source !== 'homepage' },
        ]"
        :disabled="searchIsDisabled"
        type="button"
        data-cy="search-button"
        @click="search"
      >
        <i
          v-if="source !== 'homepage'"
          class="icon-search"
          aria-hidden="true"
        />
        <span :class="{ 'sr-only': source !== 'homepage' }">Rechercher</span>
      </button>
    </div>
  </div>
</template>

<script>
import {
 ref, computed, onMounted, watchEffect,
} from 'vue';
import { UserService, SettingService } from '@/services';
import { LocalStoragePlugin } from '@/plugins';
import { useUserData, useLrmData } from '@/stores';
import { useEulerian } from '@/composables';
import { getTitlesHierarchyStringFromElement } from '@/helpers';

import SearchComboboxSpeciality from '@/components/chargementProgressifComponents/searchComponents/SearchComboboxSpeciality.component.vue';
import SearchComboboxLocation from '@/components/chargementProgressifComponents/searchComponents/SearchComboboxLocation.component.vue';

export default {
  name: 'SearchEngine',
  components: {
    SearchComboboxSpeciality,
    SearchComboboxLocation,
  },
  props: {
    source: {
      type: String,
      default: 'homepage',
    },
  },
  setup(props) {
    const comboboxJob = ref(null);
    const comboboxLocation = ref(null);

    const lrmStore = useLrmData();
    const userStore = useUserData();

    onMounted(async () => {
      const res = await UserService.getCurrentUser();
      userStore.setCurrentUser(res);

      if (props.source === 'header') {
        lrmStore.setSpeciality();
      }
    });

    const searchIsDisabled = computed(() => (
      comboboxJob?.value?.input?.length < 3
      || comboboxLocation?.value?.input?.length === 0
    ));

    const {
      addTrackingData,
      sendDataToEulerian,
    } = useEulerian();

    function search() {
      if (searchIsDisabled.value) return;

      const localStorageSearchText = LocalStoragePlugin.get('search_text');

      if (!localStorageSearchText) {
        LocalStoragePlugin.set('search_text', comboboxJob.value.input);
      } else {
        const localStorageSearchTextTokens = localStorageSearchText.split('|');

        const textFound = localStorageSearchTextTokens.find((x) => x === comboboxJob.value.input);

        if (!textFound) {
          if (localStorageSearchTextTokens.length > 3) {
            localStorageSearchTextTokens.pop();
          }

          localStorageSearchTextTokens.unshift(comboboxJob.value.input);
          LocalStoragePlugin.set('search_text', localStorageSearchTextTokens.join('|'));
        }
      }

      let regulatorTerritories = [];
      if (userStore.currentUser.isRegulator) {
        userStore.currentUser.territory.forEach((element) => {
          regulatorTerritories = [...regulatorTerritories, ...Object.values(element)];
        });
      }

      const locationQuery = `/sas/recherche?text=${encodeURIComponent(comboboxJob.value.input)}&loc=${encodeURIComponent(comboboxLocation.value.input)}`;

      const searchType = props.source === 'header' ? 'header-search-button' : 'homepage-search-button';
      SettingService
        .postSearchLog(searchType, regulatorTerritories)
        .finally(() => {
          trackData();
          window.location.href = locationQuery;
        });
    }

    function trackData() {
      const buttonElement = document.querySelector('#btn-search');
      const headingHierarchy = getTitlesHierarchyStringFromElement(buttonElement);

      addTrackingData('actionname', `search_${headingHierarchy}`);
      addTrackingData('actionlabel', `search,${comboboxLocation.value.input},${comboboxJob.value.input},search_main,${document.title}`);

      sendDataToEulerian(true);
    }

    // Permet de stocker et mettre a jour le texte de recherche et la localisation dans le store
    watchEffect(() => {
      addTrackingData('search_terms', comboboxJob?.value?.input ?? '');
      addTrackingData('search_location', comboboxLocation?.value?.input ?? '');
    });

    return {
      comboboxJob,
      comboboxLocation,
      searchIsDisabled,
      search,
      trackData,
    };
  },
};
</script>
