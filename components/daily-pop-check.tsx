import Image from "next/image";

type Props = {
  count: number;
  embedded?: boolean;
};

function getState(count: number) {
  if (count <= 0) {
    return {
      number: "–",
      pill: "bg-[#bbf7d0] border-green-400",
      numberColor: "text-green-700",
      message: "a fresh start! what will you pick? 💚",
      image: "/icon.svg",
    };
  }
  if (count === 1) {
    return {
      number: "1",
      pill: "bg-[#bbf7d0] border-green-400",
      numberColor: "text-green-700",
      message: "the sweet spot. keep it up! 💚",
      image: "/icon.svg",
    };
  }
  if (count === 2) {
    return {
      number: "2",
      pill: "bg-[#fde047] border-yellow-500",
      numberColor: "text-yellow-700",
      message: "feeling fizzy! remember to sip water. 💛",
      image: "/canicon2.svg",
    };
  }
  return {
    number: String(count),
    pill: "bg-[#fca5a5] border-red-400",
    numberColor: "text-red-700",
    message: "maximum fizz! water break time. ❤️",
    image: "/canicon3.svg",
  };
}

export function DailyPopCheck({ count, embedded = false }: Props) {
  const state = getState(count);
  const content = (
    <>
      <div className="flex items-center justify-center gap-2">
        <Image
          src="/3bubbles.svg"
          alt=""
          width={56}
          height={56}
          className="h-8 w-auto"
          aria-hidden="true"
        />
        <h2 className="text-center text-lg font-extrabold lowercase text-[#68E0EC]">
          today&apos;s pop check
        </h2>
        <Image
          src="/3bubbles.svg"
          alt=""
          width={56}
          height={56}
          className="h-8 w-auto -scale-x-100"
          aria-hidden="true"
        />
      </div>

      <div
        className={`relative mx-auto mt-2 flex w-full max-w-[16rem] items-center justify-between gap-4 overflow-hidden rounded-full border-[3px] px-6 py-0 sm:max-w-[18rem] sm:px-8 sm:py-1 ${state.pill}`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-white/80 via-white/35 to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-[10%] bottom-1 h-[28%] rounded-full bg-white/20 blur-[2px]" aria-hidden="true" />
        <span
          className={`relative ml-4 font-[family-name:var(--font-anak-bijak)] text-7xl font-black leading-none sm:ml-5 sm:text-8xl ${state.numberColor} ${
            state.number === "–" ? "translate-x-2 translate-y-2 sm:translate-x-2 sm:translate-y-3" : "translate-y-1 sm:translate-y-2"
          }`}
        >
          {state.number}
        </span>
        <Image
          src={state.image}
          alt="cute pink pop can"
          width={140}
          height={140}
          className="relative mr-2 h-20 w-auto shrink-0 sm:mr-3 sm:h-24"
          priority
        />
      </div>

      <p className="mt-4 text-center text-sm lowercase text-muted">{state.message}</p>
    </>
  );

  if (embedded) return content;

  return (
    <section className="rounded-3xl border border-card-border bg-white px-5 py-4 shadow-sm">
      {content}
    </section>
  );
}
