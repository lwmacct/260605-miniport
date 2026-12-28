package service

import (
	"database/sql"
	"slices"
	"testing"

	"github.com/stretchr/testify/require"
	"github.com/uptrace/bun"
	"github.com/uptrace/bun/dialect/sqlitedialect"
	"github.com/uptrace/bun/driver/sqliteshim"

	"github.com/lwmacct/260605-miniport/internal/infra/dbschema"
	"github.com/lwmacct/260605-miniport/internal/repository"
)

func newServiceTestStore(t *testing.T) *repository.Store {
	t.Helper()
	sqldb, err := sql.Open(sqliteshim.ShimName, ":memory:")
	require.NoError(t, err)
	db := bun.NewDB(sqldb, sqlitedialect.New())
	t.Cleanup(func() { _ = db.Close() })
	models := slices.Concat(repository.GithubSchema(), repository.PortsvcSchema())
	statements := slices.Concat(repository.GithubIndexesSchema(), repository.PortsvcIndexesSchema())
	require.NoError(t, dbschema.Apply(t.Context(), db, models, statements))
	return repository.NewStore(db)
}

func TestCreatePortGroupAllocatesSequentialPrefixes(t *testing.T) {
	svc := NewPortsvcService(newServiceTestStore(t))

	first, err := svc.CreatePortGroup(t.Context(), PortGroupPayload{})
	require.NoError(t, err)
	require.Equal(t, 1000, first.PortPrefix)

	second, err := svc.CreatePortGroup(t.Context(), PortGroupPayload{})
	require.NoError(t, err)
	require.Equal(t, 1001, second.PortPrefix)
}

func TestCreatePortGroupRejectsAllocatedPrefix(t *testing.T) {
	svc := NewPortsvcService(newServiceTestStore(t))

	_, err := svc.CreatePortGroup(t.Context(), PortGroupPayload{PortPrefix: 1000})
	require.NoError(t, err)

	_, err = svc.CreatePortGroup(t.Context(), PortGroupPayload{PortPrefix: 1000})
	require.ErrorIs(t, err, ErrPortsvcConflict)
}

func TestDeletePortGroupReportsMissing(t *testing.T) {
	svc := NewPortsvcService(newServiceTestStore(t))

	err := svc.DeletePortGroup(t.Context(), "01a2bad0-854a-7e4d-9796-cf960c6a0f01")
	require.ErrorIs(t, err, ErrPortsvcNotFound)
}
