package server

import (
	"context"
	"fmt"
	"slices"

	"github.com/lwmacct/260630-go-hsr-shared/pkg/database"
	"github.com/lwmacct/260630-go-hsr-shared/pkg/module"
	"github.com/lwmacct/260630-go-hsr-shared/pkg/requestctx"

	"github.com/lwmacct/260605-miniport/internal/config"
	"github.com/lwmacct/260605-miniport/internal/infra/dbschema"
	"github.com/lwmacct/260605-miniport/internal/repository"
)

func newDependencies(ctx context.Context, cfg *config.Config) (*dependencies, error) {
	authCfg, err := config.NormalizeAuthMe(cfg.Server.HTTP.AuthMe)
	if err != nil {
		return nil, fmt.Errorf("configure authentication: %w", err)
	}
	cfg.Server.HTTP.AuthMe = authCfg
	authRuntime, err := newAccessAuth(ctx, authCfg)
	if err != nil {
		return nil, fmt.Errorf("configure authentication: %w", err)
	}

	db, err := database.Open(ctx, databaseConfig(cfg.Server.Database))
	if err != nil {
		return nil, fmt.Errorf("open database: %w", err)
	}

	schemaModels := slices.Concat(repository.GithubSchema(), repository.PortsvcSchema())
	schemaStatements := slices.Concat(repository.GithubIndexesSchema(), repository.PortsvcIndexesSchema())
	schemaFingerprint, err := dbschema.Fingerprint(ctx, schemaModels, schemaStatements)
	if err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("compute database schema fingerprint: %w", err)
	}
	if err := dbschema.EnsureCurrent(ctx, db, schemaFingerprint, schemaModels); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("validate database schema: %w", err)
	}

	modules, err := module.Build(ctx, db,
		NewCoreSpec(),
		NewGithubSpec(ctx, cfg),
		NewPortsvcSpec(),
	)
	if err != nil {
		_ = db.Close()
		return nil, err
	}

	return &dependencies{
		db:       db,
		modules:  modules,
		auth:     authRuntime,
		github:   module.MustGet[*GithubModule](modules, "github"),
		portsvc:  module.MustGet[*PortsvcModule](modules, "portsvc"),
		requests: requestctx.NewMiddleware(cfg.Server.HTTP.TrustedProxies),
	}, nil
}

func (d *dependencies) Close() {
	if d == nil {
		return
	}
	if d.tlsStore != nil {
		_ = d.tlsStore.Close()
		d.tlsStore = nil
	}
	if d.modules != nil {
		_ = d.modules.Close()
		d.modules = nil
	}
	if d.db != nil {
		_ = d.db.Close()
		d.db = nil
	}
	d.auth = nil
	d.github = nil
	d.portsvc = nil
}

func databaseConfig(cfg config.ServerDatabase) database.Config {
	return database.Config{
		Type:   cfg.Type,
		SQLite: cfg.SQLite,
		PGSQL: database.PGSQLConfig{
			Host:     cfg.PGSQL.Host,
			Port:     cfg.PGSQL.Port,
			User:     cfg.PGSQL.User,
			Database: cfg.PGSQL.Database,
			Password: cfg.PGSQL.Password,
		},
	}
}
