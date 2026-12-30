CREATE FUNCTION "keep_private_company"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."is_example" THEN
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "keep_private_company" BEFORE DELETE ON "company" FOR EACH ROW EXECUTE FUNCTION "keep_private_company"();
