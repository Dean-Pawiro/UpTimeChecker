// Replaces req.body with the checked and cleaned values, or answers 400 with the
// first problem. Drops fields the schema does not know, and fields that were not
// sent: saving those as undefined would empty them in the database.
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      return res.status(400).json({ error: result.error.issues[0].message });
    }
    req.body = Object.fromEntries(
      Object.entries(result.data).filter(([, value]) => value !== undefined),
    );
    return next();
  };
}
