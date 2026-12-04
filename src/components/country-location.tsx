import flagCodes from '@/config/country-flags.json';

const availableFlags = new Set(flagCodes.filter((code) => code !== 'XX'));

/** A registration IP's country label, with a locally hosted flag when known. */
export function CountryLocation({
  code,
  label,
}: {
  code: string | null | undefined;
  label: string;
}) {
  const country = code?.toUpperCase();
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 align-middle">
      {country && availableFlags.has(country) && (
        <img
          src={`/images/flags/${country.toLowerCase()}.svg`}
          alt=""
          aria-hidden="true"
          width={20}
          height={15}
          loading="lazy"
          className="h-[15px] w-5 shrink-0 object-contain"
          data-country-flag={country}
        />
      )}
      <span>{label}</span>
    </span>
  );
}
