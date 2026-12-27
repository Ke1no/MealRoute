package com.laioffer.onlineorder.repository;

import com.laioffer.onlineorder.entity.OrderItemEntity;
import java.util.List;
import org.springframework.data.jdbc.repository.query.Modifying;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.ListCrudRepository;
import org.springframework.data.repository.query.Param;

public interface OrderItemRepository extends ListCrudRepository<OrderItemEntity, Long> {
    @Query("SELECT * FROM order_items WHERE cart_id = :cartId ORDER BY id")
    List<OrderItemEntity> getAllByCartId(@Param("cartId") Long cartId);

    OrderItemEntity findByCartIdAndMenuItemId(Long cartId, Long menuItemId);

    @Modifying
    @Query("DELETE FROM order_items WHERE cart_id = :cartId")
    void deleteByCartId(@Param("cartId") Long cartId);
}
