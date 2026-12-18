<template>
  <div class="dashboard-container container-full">
    <Notification
      v-if="notifData.message"
      v-bind="notifData"
    />

    <TabManager
      :tabList="tabs"
      :mainTitle="currentTabPanelContent.mainTitle"
      :defaultTab="currentTab"
      :tabsContainerClass="['dashboard-header-tab']"
      @on-tab-change="onTabChange"
    >
      <template #tabContent>
        <component
          :is="currentTabPanelContent.component"
          v-bind="currentTabPanelContent.props"
        />
      </template>
    </TabManager>
  </div>
</template>

<script>
import {
  ref,
  computed,
  onMounted,
  watchEffect,
} from 'vue';

import _isEmpty from 'lodash.isempty';
import { cookie, routeHelper } from '@/helpers';

import { DASHBOARD_TAB_LIST } from '@/const';

import {
  useUserData,
  useBaseDashboard,
  useEffectorDashBoard,
  useSOSDoctorsDashboard,
} from '@/stores';

import { UserService } from '@/services';

import Notification from '@/components/sharedComponents/Notification.component.vue';
import TabManager from '@/components/sharedComponents/tabs/TabManager.component.vue';
import DashboardEffectorPanel from '@/components/dashboard/DashboardEffectorPanel.component.vue';
import DashboardSOSDoctorsPanel from '@/components/dashboard/DashboardSOSDoctorsPanel.component.vue';
import DashboardOrientationsPanel from '@/components/dashboard/DashboardOrientationsPanel.component.vue';
import DashboardComplementaryInfoPanel from '@/components/dashboard/DashboardComplementaryInfoPanel.component.vue';
import DashboardDeclaredParticipantsPanel from '@/components/dashboard/DashboardDeclaredParticipantsPanel.component.vue';

export default {
  components: {
    Notification,
    TabManager,
    DashboardEffectorPanel,
    DashboardSOSDoctorsPanel,
    DashboardOrientationsPanel,
    DashboardComplementaryInfoPanel,
    DashboardDeclaredParticipantsPanel,
  },
  setup() {
    const currentTab = ref({});

    const userDataStore = useUserData();
    const userRoles = computed(() => userDataStore.currentUser?.roles ?? []);

    const useBaseDashboardStore = useBaseDashboard();
    const useSOSDoctorsDashboardStore = useSOSDoctorsDashboard();
    const useEffectorDashBoardStore = useEffectorDashBoard();

    const userRppsAdeli = computed(() => useBaseDashboardStore.userRppsAdeli);
    const currentTabPanelContent = computed(() => {
      switch (currentTab.value.id) {
        case 'practitioner':
          return {
            component: 'DashboardEffectorPanel',
            mainTitle: useEffectorDashBoardStore.userName,
          };

        case 'sos-doctor':
          return {
            component: 'DashboardSOSDoctorsPanel',
            mainTitle: useSOSDoctorsDashboardStore.userName,
          };

        case 'orientations':
          return {
            component: 'DashboardOrientationsPanel',
            mainTitle: useBaseDashboardStore.userName,
          };

        case 'complementary-info':
          return {
            component: 'DashboardComplementaryInfoPanel',
            mainTitle: useBaseDashboardStore.userName,
          };

        case 'declared-participants':
          return {
            component: 'DashboardDeclaredParticipantsPanel',
            mainTitle: useBaseDashboardStore.userName,
          };

        default:
          return {};
      }
    });

    const tabs = computed(() => (DASHBOARD_TAB_LIST.TAB_LIST ?? [])
      .filter((tab) => tab.roles.some((role) => {
        switch (tab.id) {
          case 'sos-doctor':
            return useSOSDoctorsDashboardStore.connectedUser.isSosManager;

          case 'practitioner':
            if (userRoles.value.includes(role)) {
              /**
               * we have to manage the tab visibility for sas_gestionnaire_de_structure && sas_delegataire
               * beacause these roles can consult sas_effecteur dashboards
               */
              if (role !== 'sas_effecteur') {
                return (
                  userRppsAdeli.value
                  && !window.drupalSettings?.sas_vuejs?.isDashboardOwner
                );
              }

              return true;
            }

            return false;

          case 'orientations':
          case 'complementary-info':
          case 'declared-participants':
            return userRoles.value.includes(role);

          default:
            return false;
        }
      })));

    const defaultTab = computed(() => {
      const tabParam = routeHelper.getUrlParam('tab');
      const tab = DASHBOARD_TAB_LIST.TAB_LIST.find((tabItem) => tabItem.id === tabParam);
      const fallBackValue = { id: 'practitioner', label: 'Vos adresses' };

      /**
       * if the return tab is not defined in the url then we set the
       * first tab from the list as the default tab.
       */
      if (!tab) {
        return tabs.value[0] ?? fallBackValue;
      }

      return tab ?? fallBackValue;
    });

    // notification data
    const notifData = ref({});

    function onTabChange(tab) {
      if (tab.id !== currentTab.value.id) {
        currentTab.value = tab;
      }
    }

    // force cookie removal
    cookie.removeCookie('sas_aggregator_token');

    onMounted(async () => {
      const userIdFromUrl = routeHelper.getUrlParam('userId');
      const userParams = userIdFromUrl ? { userId: userIdFromUrl } : {};
      const currentUser = await UserService.getCurrentUser();
      let userInfo = await UserService.getUserInfo(userParams);

      if (_isEmpty(userInfo)) {
        userInfo = { uid: userIdFromUrl };
      }

      userDataStore.setCurrentUser(currentUser);
      useBaseDashboardStore.setCurrentUserData(userInfo);
    });

    watchEffect(() => {
      currentTab.value = defaultTab.value;
    });

    return {
      tabs,
      currentTab,
      notifData,
      currentTabPanelContent,
      onTabChange,
      userRoles,
      defaultTab,
    };
  },
};
</script>
