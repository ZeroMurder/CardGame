import { useForm } from "react-hook-form";

type ProfileFormValues = {
  firstName: string;
  email: string;
  age?: number;
};

export default function ProfileForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>();

  const onSubmit = (data: ProfileFormValues) => {
    console.log(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input
        {...register("firstName", {
          required: "Имя обязательно",
          minLength: { value: 2, message: "Минимум 2 символа" },
        })}
      />
      <p>{errors.firstName?.message}</p>

      <input
        {...register("email", {
          required: "Email обязателен",
          pattern: {
            value: /^\S+@\S+\.\S+$/,
            message: "Некорректный email",
          },
        })}
      />
      <p>{errors.email?.message}</p>

      <input
        type="number"
        {...register("age", {
          valueAsNumber: true,
        })}
      />
      <p>{errors.age?.message}</p>

      <button type="submit">Отправить</button>
    </form>
  );
}