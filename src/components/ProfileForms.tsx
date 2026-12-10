import { useForm } from "react-hook-form";
import { cleanEmail, cleanName } from "../security/guard";

type ProfileFormValues = {
  firstName: string;
  email: string;
  age?: number;
};

const RULES = {
  firstName: {
    validate: (v: string) =>
      cleanName(v) ?? "От 2 до 32 символов, без специальных знаков.",
  },
  email: {
    validate: (v: string) => cleanEmail(v) ?? "Некорректный адрес.",
  },
  age: {
    min: { value: 0, message: "Возраст не может быть отрицательным." },
    max: { value: 120, message: "Проверьте значение." },
  },
} as const;

export default function ProfileForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<ProfileFormValues>({ mode: "onBlur" });

  const onSubmit = async (raw: ProfileFormValues) => {
    // Clean again right before transport — do not trust the form layer.
    const payload = {
      firstName: cleanName(raw.firstName)!,
      email: cleanEmail(raw.email)!,
      age: raw.age,
    };
    // Placeholder transport; replace with fetch() when the backend lands.
    await new Promise((resolve) => setTimeout(resolve, 180));
    if (import.meta.env.DEV) console.info("profile.saved", payload);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label>
        Имя
        <input
          autoComplete="given-name"
          aria-invalid={Boolean(errors.firstName)}
          {...register("firstName", RULES.firstName)}
        />
        {errors.firstName && <span role="alert">{errors.firstName.message}</span>}
      </label>

      <label>
        Email
        <input
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          {...register("email", RULES.email)}
        />
        {errors.email && <span role="alert">{errors.email.message}</span>}
      </label>

      <label>
        Возраст
        <input
          type="number"
          inputMode="numeric"
          aria-invalid={Boolean(errors.age)}
          {...register("age", { valueAsNumber: true, min: RULES.age.min, max: RULES.age.max })}
        />
        {errors.age && <span role="alert">{errors.age.message}</span>}
      </label>

      <button type="submit" className="gold-button wide" disabled={isSubmitting}>
        {isSubmitting ? "Сохранение…" : isSubmitSuccessful ? "Сохранено" : "Отправить"}
      </button>
    </form>
  );
}