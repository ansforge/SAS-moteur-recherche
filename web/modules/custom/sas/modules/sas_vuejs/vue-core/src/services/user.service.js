import { SAS_CURRENT_USER, SAS_API_DRUPAL } from '@/const';
import { ApiPlugin } from '@/plugins';

export const getCurrentUser = async () => {
  try {
    const result = await ApiPlugin.get(`${SAS_CURRENT_USER}`);
    return result.data;
  } catch (e) {
    console.error('Error fetching current user\n', e);
    return {};
  }
};

export const getUserInfo = async (params = {}) => {
  try {
    const result = await ApiPlugin({
      method: 'GET',
      url: `${SAS_API_DRUPAL}/drupal/user/info`,
      params,
    });
    return result.data;
  } catch (e) {
    console.error('Error fetching user info\n', e);
    return {};
  }
};
