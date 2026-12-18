<template>
  <ModalWrapper
    v-if="isOpen"
    :title
    modalId="card-panel"
    modalClass="card-panel-modal"
    teleportTo="#sas-search-wrapper"
    :customStyle="customModalStyle"
    @on-close-modal="isOpen = false"
  >
    <SearchCardPanelPolymorph :card>
      <template #headline>
        <!--specialities-->
        <div
          v-if="specialities?.length"
          class="card-panel-item card-panel-specialities"
        >
          {{ specialities.join(', ') }}
        </div>

        <!--logo participation au SAS-->
        <div
          v-if="showSasParticipation(card)"
          class="card-panel-item card-panel-logo"
        >
          <i
            class="sas-icon sas-icon-cnam"
            aria-describedby="sasParticipationLabel"
          />
          <span
            id="sasParticipationLabel"
            class="card-panel-participation-label"
          >
            {{ sasParticipationLabel }}
          </span>
        </div>
      </template>

      <!--is it necessary ?-->
      <template
        v-if="manageClusterLink.showBloc"
        #clusterLink
      >
        <div class="card-panel-item">
          <NodeClusterLink
            v-bind="manageClusterLink.blocElements"
            @enter-node-cluster="isOpen = false"
          />
        </div>
      </template>

      <template
        v-if="phoneNumbersToDisplay?.length"
        #phoneNumber
      >
        <ul class="card-panel-item card-panel-phone-number resetul">
          <li
            v-for="(tel, idx) in phoneNumbersToDisplay"
            :key="idx"
            class="phone-item"
          >
            <span class="phone-type">{{ tel.label }}</span>
            <span class="phone-number">{{ tel.num }}</span>
          </li>
        </ul>
      </template>

      <template
        v-if="showAdditionalInfo(card)"
        #additional
      >
        <div class="card-panel-item card-panel-additional-info-zone">
          <span
            id="descAdditionalInfo"
            class="additional-info-title"
          >
            Informations complémentaires {{ isStructure ? 'de la structure' : 'du professionnel de santé' }}
          </span>
          <p
            class="additional-info-txt"
            aria-describedby="descAdditionalInfo"
            v-html="$sanitize(card.ss_sas_additional_info)"
          />
        </div>
      </template>

      <template
        v-if="card.type !== 'cpts'"
        #address
      >
        <div class="card-panel-item card-panel-address">
          <span class="address-label">Adresse</span>
          <p>{{ card.finalAddress }}</p>
        </div>
      </template>
    </SearchCardPanelPolymorph>
  </ModalWrapper>
</template>

<script setup>
import { ref, computed, inject } from 'vue';

import ModalWrapper from '@/components/sharedComponents/modals/ModalWrapper.component.vue';
import SearchCardPanelPolymorph from '@/components/search/panels/SearchCardPanelPolymorph.vue';
import NodeClusterLink from '@/components/shared/NodeClusterLink.vue';

import { useSearchCard, DEFAULT_SEARCH_ID } from '@/composables';

import { useUserData } from '@/stores';

import { NODE_TYPES } from '@/const';

const isOpen = ref(false);
const card = ref(null);

/**
 * we need to calculate the top position of the modal to avoid it being hidden
 * by the admin toolbar
 */
const customModalStyle = computed(() => {
  const toolbar = document.getElementById('toolbar-bar');
  const toolbarItems = document.getElementById('toolbar-item-administration-tray');
  const toolbarUser = document.getElementById('toolbar-item-user-tray');
  const mainHeader = document.getElementsByClassName('main-header');

  const secondaryToolbarHeight = toolbarItems?.offsetHeight ? toolbarItems.offsetHeight : toolbarUser?.offsetHeight;

  // we substract 2px from the toolbar height to avoid the modal being too far from the main header
  const toolbarHeight = (toolbar?.offsetHeight ?? 0) + (secondaryToolbarHeight ?? 0) - 2;

  const top = (toolbarHeight >= 0 ? toolbarHeight : 0) + (mainHeader[0]?.offsetHeight ?? 0);

  return {
    top: `${top ?? 0}px`,
  };
});

const {
  showAdditionalInfo,
  showParentBloc,
  showSasParticipation,
} = useSearchCard();

const title = computed(() => {
  const titlePrefix = card.value?.cardTitle;

  if (card.value.isSOSMedecin) {
    return `${titlePrefix} - ${card.value.ss_field_identif_siret}`;
  }

  if (
    card.value.type === 'msp'
    || card.value.type === 'cpts'
    || card.value.ss_type === 'service_de_sante'
  ) {
    return `${titlePrefix} - ${card.value.ss_field_identifiant_finess}`;
  }

  return `${card.value?.cardTitle} - ${card.value?.ss_field_identifiant_rpps}` || 'Unknown person';
});

const userDataStore = useUserData();
const currentUser = computed(() => (userDataStore.currentUser));

const showEditorSkills = computed(() => (
  card.value?.agregSpecialities?.length
  && currentUser.value.isRegulator
));

const specialities = computed(() => {
  const specSet = new Set(card.value?.tm_X3b_und_field_specialite_name ?? []);

  if (showEditorSkills.value) {
    card.value?.agregSpecialities.forEach((spec) => specSet.add(spec));
  }

  return Array.from(specSet);
});

const phoneNumbersToDisplay = computed(() => {
  const tels = [];

  if (card.value?.cptsInfos?.phone) {
    tels.push({
      label: `Téléphone de la ${card.value.isCPTS ? 'CPTS' : 'MSP'}`,
      num: card.value.cptsInfos.phone,
    });
  }

  if (card.value.finalPhoneNumber) {
    tels.push({
      label: `Téléphone ${isStructure.value ? '' : 'du professionnel'}`,
      num: card.value.finalPhoneNumber,
    });
  }

  return tels;
});

const toggle = (cardToDisplay) => {
  isOpen.value = !isOpen.value;
  card.value = cardToDisplay;
};

defineExpose({
  toggle
});

const searchContext = inject('searchContext', null);
const areWeGlobalContext = computed(() => (searchContext?.value === DEFAULT_SEARCH_ID));

const getNodeType = (card) => {
  switch (card.value?.type) {
    case 'cpts':
      return NODE_TYPES.cpts;
    case 'msp':
      return NODE_TYPES.msp;
    default:
      return card.value?.its_sas_participation_via === 2 ? NODE_TYPES.cpts :
             card.value?.its_sas_participation_via === 3 ? NODE_TYPES.msp : '';
  }
};

const shouldShowBloc = (card) => {
  if (card.value?.type === 'cpts') {
    return areWeGlobalContext.value && card.value?.its_sas_structure_practitioner_count > 0;
  }

  if (card.value?.type === 'msp') {
    return areWeGlobalContext.value;
  }

  return showParentBloc(card.value) && areWeGlobalContext.value && card.value?.ss_sas_cpts_finess;
};

const getBlocElements = (card) => ({
  type: getNodeType(card),
  finess: card.value?.ss_field_identifiant_finess || card.value?.ss_sas_cpts_finess,
});

/**
 * manage cluster link display and data
 */
const manageClusterLink = computed(() => {
  const nodeType = getNodeType(card);

  return {
    showBloc: shouldShowBloc(card) && nodeType,
    blocElements: getBlocElements(card),
  };
});

const isStructure = computed(() => {
  switch (card.value.ss_type) {
    case 'professionnel_de_sante':
      return false;

    case 'service_de_sante':
    case 'finess_institution':
    case 'entite_geographique':
    case 'health_institution':
    case 'care_deals':
      return true;

    default:
      return false;
  }
});

const sasParticipationLabel = computed(() => {
  // for CPTS and MSP, we need to replace the generic label by the actual CPTS/MSP name
  if (card.value.cptsInfos?.label) {
    return card.value.sasParticipationLabel.replace(/la CPTS|une MSP/g, card.value.cptsInfos?.label);
  }

  // for individual SAS participation, we need to add the "à titre individuel" suffix
  if (card.value.its_sas_participation_via === 1) {
    return `${card.value.sasParticipationLabel} à titre individuel`;
  }

  return card.value.sasParticipationLabel;
});
</script>
