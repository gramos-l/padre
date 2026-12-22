"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type LoginState } from "./actions";

const initialState: LoginState = { error: null, info: null };

export default function LoginPage() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [signInState, signInAction, signInPending] = useActionState(signIn, initialState);
  const [signUpState, signUpAction, signUpPending] = useActionState(signUp, initialState);

  const action = mode === "sign-in" ? signInAction : signUpAction;
  const state = mode === "sign-in" ? signInState : signUpState;
  const pending = mode === "sign-in" ? signInPending : signUpPending;

  return (
    <main className="flex-1 flex flex-col justify-center px-5 py-10 max-w-device mx-auto w-full screen-fade-in">
      <h1 className="text-[1.75rem] font-bold text-label mb-1">Gestión presupuestaria</h1>
      <p className="text-label-2 text-[0.9375rem] mb-8">
        {mode === "sign-in" ? "Inicia sesión para ver tu presupuesto." : "Crea tu cuenta."}
      </p>

      <form action={action} className="flex flex-col gap-3">
        <input
          className="field"
          type="email"
          name="email"
          placeholder="Email"
          autoComplete="email"
          inputMode="email"
          required
        />
        <input
          className="field"
          type="password"
          name="password"
          placeholder="Contraseña"
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          required
          minLength={mode === "sign-up" ? 8 : undefined}
        />

        {state.error && (
          <p role="alert" className="text-[0.875rem] text-red">
            {state.error}
          </p>
        )}
        {state.info && (
          <p role="status" className="text-[0.875rem] text-green">
            {state.info}
          </p>
        )}

        <button type="submit" className="btn btn--prominent btn--block mt-2" disabled={pending}>
          {mode === "sign-in" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
      </form>

      <button
        type="button"
        className="btn btn--plain mt-4 self-center"
        onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
      >
        {mode === "sign-in" ? "Crear una cuenta nueva" : "Ya tengo cuenta"}
      </button>
    </main>
  );
}
