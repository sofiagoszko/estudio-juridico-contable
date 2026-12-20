export type AppEnv = {
  Bindings: Env;
  Variables: { requestId: string };
};

export type AdminEnv = {
  Bindings: Env;
  Variables: AppEnv['Variables'] & { userEmail: string };
};
