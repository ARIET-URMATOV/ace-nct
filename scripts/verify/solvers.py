"""All solvers, by the `solver` name a generator writes into `problem`."""
from solvers_algebra import SOLVERS as ALGEBRA
from solvers_ege13 import SOLVERS as EGE13
from solvers_ege14 import SOLVERS as EGE14
from solvers_ege15 import SOLVERS as EGE15
from solvers_ege16 import SOLVERS as EGE16
from solvers_ege17 import SOLVERS as EGE17
from solvers_ege18 import SOLVERS as EGE18
from solvers_ege19 import SOLVERS as EGE19
from solvers_graph import SOLVERS as GRAPH
from solvers_oge21 import SOLVERS as OGE21
from solvers_oge23 import SOLVERS as OGE23
from solvers_oge24 import SOLVERS as OGE24
from solvers_oge25 import SOLVERS as OGE25
from solvers_sandan import SOLVERS as SANDAN

SOLVERS = {**OGE21, **ALGEBRA, **GRAPH, **OGE23, **OGE24, **OGE25, **EGE16, **EGE13, **EGE15, **EGE18, **EGE14, **EGE17, **EGE19, **SANDAN}
