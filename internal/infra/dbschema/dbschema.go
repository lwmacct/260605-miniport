package dbschema

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"reflect"
	"strings"
	"time"

	"github.com/uptrace/bun"
	"github.com/uptrace/bun/dialect"
	"github.com/uptrace/bun/dialect/sqlitedialect"
	"github.com/uptrace/bun/driver/sqliteshim"
)

const schemaMetadataTable = "schema_metadata"

var ErrSchemaMismatch = errors.New("database schema mismatch")

type SchemaMetadataModel struct {
	bun.BaseModel `bun:"table:schema_metadata,alias:schema_metadata"`

	ID          string    `bun:"id,pk"`
	Fingerprint string    `bun:"fingerprint,notnull"`
	AppliedAt   time.Time `bun:"applied_at,notnull"`
}

func Fingerprint(ctx context.Context, models []any, statements []string) (string, error) {
	sqldb, err := sql.Open(sqliteshim.ShimName, ":memory:")
	if err != nil {
		return "", fmt.Errorf("open fingerprint database: %w", err)
	}
	db := bun.NewDB(sqldb, sqlitedialect.New())
	defer func() { _ = db.Close() }()
	if err := Apply(ctx, db, models, statements); err != nil {
		return "", fmt.Errorf("build fingerprint schema: %w", err)
	}

	var rows []struct {
		Name string `bun:"name"`
		SQL  string `bun:"sql"`
	}
	if err := db.NewRaw(
		`SELECT name, sql FROM sqlite_schema WHERE type IN ('table', 'index') AND name NOT LIKE 'sqlite_%' ORDER BY type, name`,
	).Scan(ctx, &rows); err != nil {
		return "", fmt.Errorf("read fingerprint schema: %w", err)
	}

	digest := sha256.New()
	for _, row := range rows {
		_, _ = fmt.Fprintf(digest, "%s:%s\n", row.Name, row.SQL)
	}
	return hex.EncodeToString(digest.Sum(nil)), nil
}

func EnsureCurrent(ctx context.Context, db *bun.DB, fingerprint string, models []any) error {
	if strings.TrimSpace(fingerprint) == "" {
		return errors.New("schema fingerprint is empty")
	}
	expectedTables := make(map[string]struct{}, len(models)+1)
	for _, model := range models {
		table := modelTableName(model)
		if table == "" {
			return fmt.Errorf("%w: schema model has no table name", ErrSchemaMismatch)
		}
		expectedTables[table] = struct{}{}
	}

	return db.RunInTx(ctx, nil, func(ctx context.Context, tx bun.Tx) error {
		if _, err := tx.NewCreateTable().Model((*SchemaMetadataModel)(nil)).IfNotExists().Exec(ctx); err != nil {
			return fmt.Errorf("create schema metadata table: %w", err)
		}

		tables, err := listTables(ctx, tx)
		if err != nil {
			return err
		}

		var currentFingerprint string
		err = tx.NewSelect().
			Model((*SchemaMetadataModel)(nil)).
			Column("fingerprint").
			Where("id = ?", "schema").
			Scan(ctx, &currentFingerprint)
		if err == nil {
			if currentFingerprint != fingerprint {
				return fmt.Errorf("%w: metadata fingerprint does not match current schema", ErrSchemaMismatch)
			}
			return compareTables(expectedTables, tables)
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("read schema metadata: %w", err)
		}
		if len(tables) > 0 {
			return fmt.Errorf("%w: database is not empty and has no current schema metadata", ErrSchemaMismatch)
		}
		if _, err := tx.NewInsert().Model(&SchemaMetadataModel{
			ID: "schema", Fingerprint: fingerprint, AppliedAt: time.Now().UTC(),
		}).Exec(ctx); err != nil {
			return fmt.Errorf("initialize schema metadata: %w", err)
		}
		return nil
	})
}

func Apply(ctx context.Context, db *bun.DB, models []any, statements []string) error {
	if db.Dialect().Name() == dialect.SQLite {
		if _, err := db.ExecContext(ctx, `PRAGMA foreign_keys = ON`); err != nil {
			return fmt.Errorf("enable sqlite foreign keys: %w", err)
		}
	}

	for _, model := range models {
		if _, err := db.NewCreateTable().Model(model).IfNotExists().Exec(ctx); err != nil {
			return fmt.Errorf("create table: %w", err)
		}
	}

	for _, stmt := range statements {
		if _, err := db.ExecContext(ctx, stmt); err != nil {
			return fmt.Errorf("apply schema statement: %w", err)
		}
	}

	return nil
}

func modelTableName(model any) string {
	modelType := reflect.TypeOf(model)
	if modelType == nil {
		return ""
	}
	if modelType.Kind() == reflect.Pointer {
		modelType = modelType.Elem()
	}
	if modelType.Kind() != reflect.Struct {
		return ""
	}
	field, ok := modelType.FieldByName("BaseModel")
	if !ok || !field.Anonymous || field.Type != reflect.TypeOf(bun.BaseModel{}) {
		return ""
	}
	for _, part := range strings.Split(field.Tag.Get("bun"), ",") {
		if value, ok := strings.CutPrefix(part, "table:"); ok {
			return value
		}
	}
	return ""
}

func listTables(ctx context.Context, tx bun.Tx) (map[string]struct{}, error) {
	var names []string
	query := fmt.Sprintf(
		`SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE' AND table_name != '%s' ORDER BY table_name`,
		schemaMetadataTable,
	)
	if tx.Dialect().Name() == dialect.SQLite {
		query = fmt.Sprintf(
			`SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%%' AND name != '%s' ORDER BY name`,
			schemaMetadataTable,
		)
	}
	if err := tx.NewRaw(query).Scan(ctx, &names); err != nil {
		return nil, fmt.Errorf("list database tables: %w", err)
	}
	out := make(map[string]struct{}, len(names))
	for _, name := range names {
		out[name] = struct{}{}
	}
	return out, nil
}

func compareTables(expected, actual map[string]struct{}) error {
	for table := range actual {
		if _, ok := expected[table]; !ok {
			return fmt.Errorf("%w: unexpected table %q", ErrSchemaMismatch, table)
		}
	}
	for table := range expected {
		if _, ok := actual[table]; !ok {
			return fmt.Errorf("%w: missing table %q", ErrSchemaMismatch, table)
		}
	}
	return nil
}
