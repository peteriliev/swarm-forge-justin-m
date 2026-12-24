/** The address lines and phone, one paragraph each. */
export function AddressBlock({ lines, phone }: { lines: string[]; phone: string }) {
  return (
    <>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p>{phone}</p>
    </>
  );
}
