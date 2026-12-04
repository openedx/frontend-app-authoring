/* eslint-disable import/no-extraneous-dependencies */
import { AxiosError } from 'axios';

export const getMessageFromAxiosError = (error: AxiosError) => {
  let errorMessage: string | undefined;
  try {
    // @ts-ignore
    errorMessage = error.response?.data?.error;
  } catch {
    errorMessage = undefined;
  }

  return errorMessage;
};
