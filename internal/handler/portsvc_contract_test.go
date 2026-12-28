package handler

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"slices"
	"strings"
	"testing"

	"github.com/danielgtaylor/huma/v2"
	"github.com/danielgtaylor/huma/v2/humatest"
	"github.com/stretchr/testify/require"
	"github.com/uptrace/bun"
	"github.com/uptrace/bun/dialect/sqlitedialect"
	"github.com/uptrace/bun/driver/sqliteshim"

	"github.com/lwmacct/260605-miniport/internal/infra/dbschema"
	"github.com/lwmacct/260605-miniport/internal/repository"
	"github.com/lwmacct/260605-miniport/internal/service"
)

func newContractAPI(t *testing.T) humatest.TestAPI {
	t.Helper()
	sqldb, err := sql.Open(sqliteshim.ShimName, ":memory:")
	require.NoError(t, err)
	db := bun.NewDB(sqldb, sqlitedialect.New())
	t.Cleanup(func() { _ = db.Close() })
	models := slices.Concat(repository.GithubSchema(), repository.PortsvcSchema())
	statements := slices.Concat(repository.GithubIndexesSchema(), repository.PortsvcIndexesSchema())
	require.NoError(t, dbschema.Apply(t.Context(), db, models, statements))

	_, api := humatest.New(t, huma.DefaultConfig("Miniport API", "1.0.0"))
	RegisterPortsvc(api, Services{Portsvc: service.NewPortsvcService(repository.NewStore(db))})
	return api
}

func hostBatch(name string) map[string]any {
	return map[string]any{
		"items": []map[string]any{{"name": name, "ip": "10.0.0.12", "status": "active"}},
	}
}

func TestHostsBatchCreateReturnsCreatedItems(t *testing.T) {
	api := newContractAPI(t)

	resp := api.Post("/console/hosts", hostBatch("miniport-host-01"))
	require.Equal(t, http.StatusCreated, resp.Code)

	var created struct {
		Items []map[string]any `json:"items"`
	}
	require.NoError(t, json.Unmarshal(resp.Body.Bytes(), &created))
	require.Len(t, created.Items, 1)
	require.NotEmpty(t, created.Items[0]["id"])

	list := api.Get("/console/hosts")
	require.Equal(t, http.StatusOK, list.Code)
	var listed struct {
		Items []map[string]any `json:"items"`
	}
	require.NoError(t, json.Unmarshal(list.Body.Bytes(), &listed))
	require.Len(t, listed.Items, 1)
}

func TestHostsBatchRollsBackOnConflict(t *testing.T) {
	api := newContractAPI(t)
	require.Equal(t, http.StatusCreated, api.Post("/console/hosts", hostBatch("miniport-host-01")).Code)

	conflict := api.Post("/console/hosts", map[string]any{
		"items": []map[string]any{
			{"name": "miniport-host-02", "status": "active"},
			{"name": "miniport-host-01", "status": "active"},
		},
	})
	require.Equal(t, http.StatusConflict, conflict.Code)
	require.Contains(t, conflict.Body.String(), "urn:problem:portsvc-resource-conflict")

	var listed struct {
		Items []map[string]any `json:"items"`
	}
	require.NoError(t, json.Unmarshal(api.Get("/console/hosts").Body.Bytes(), &listed))
	require.Len(t, listed.Items, 1, "the first item of a failed batch must not persist")
}

func TestHostsDeleteMissingReturnsProblem(t *testing.T) {
	api := newContractAPI(t)

	resp := api.Delete("/console/hosts", map[string]any{
		"ids": []string{"01a2bad0-854a-7e4d-9796-cf960c6a0f01"},
	})
	require.Equal(t, http.StatusNotFound, resp.Code)
	require.Contains(t, resp.Body.String(), "urn:problem:portsvc-resource-not-found")
}

func TestHostsUpdateStillRequiresName(t *testing.T) {
	api := newContractAPI(t)
	created := api.Post("/console/hosts", hostBatch("miniport-host-01"))
	require.Equal(t, http.StatusCreated, created.Code)
	var createdBody struct {
		Items []struct {
			ID string `json:"id"`
		} `json:"items"`
	}
	require.NoError(t, json.Unmarshal(created.Body.Bytes(), &createdBody))

	resp := api.Put("/console/hosts", map[string]any{
		"items": []map[string]any{{"id": createdBody.Items[0].ID}},
	})
	require.Equal(t, http.StatusUnprocessableEntity, resp.Code)
	require.Contains(t, resp.Body.String(), "validation failed")
}

func TestPortGroupsExportCSV(t *testing.T) {
	api := newContractAPI(t)
	created := api.Post("/console/port-groups", map[string]any{
		"items": []map[string]any{{"portPrefix": 1200, "environmentName": "miniport-dind-01"}},
	})
	require.Equal(t, http.StatusCreated, created.Code)

	resp := api.Get("/console/port-groups/export.csv")
	require.Equal(t, http.StatusOK, resp.Code)
	require.Contains(t, resp.Header().Get("Content-Type"), "text/csv")
	lines := strings.Split(strings.TrimSpace(resp.Body.String()), "\n")
	require.Len(t, lines, 2)
	require.Contains(t, lines[0], "port_prefix")
	require.Contains(t, lines[1], "miniport-dind-01")
	require.Contains(t, lines[1], "1200")
}
